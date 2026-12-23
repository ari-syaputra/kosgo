import crypto from 'crypto';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { processAiMessage, triageMaintenancePhoto } from '@/lib/ai-service';
import { sendWANotification } from '@/lib/whatsapp';

function normalizePhone(phone) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
  if (digits.startsWith('+')) digits = digits.slice(1);
  return digits;
}

function phoneVariants(phone) {
  const normalized = normalizePhone(phone);
  return normalized
    ? [normalized, `+${normalized}`, normalized.startsWith('62') ? `0${normalized.slice(2)}` : normalized]
    : [];
}

export async function GET() {
  return NextResponse.json({ ok: true, endpoint: '/api/webhooks/whatsapp' });
}

export async function POST(request) {
  const contentType = request.headers.get('content-type') || '';
  let body = {};

  try {
    if (contentType.includes('application/x-www-form-urlencoded')) {
      body = Object.fromEntries(await request.formData());
    } else if (contentType.includes('multipart/form-data')) {
      body = Object.fromEntries(await request.formData());
    } else {
      body = await request.json();
    }
  } catch (error) {
    console.error('Gagal mem-parsing webhook Fonnte:', error);
  }

  const payload = body?.data && typeof body.data === 'object' ? { ...body, ...body.data } : body;

  if (process.env.FONNTE_WEBHOOK_SECRET) {
    const supplied = request.headers.get('x-fonnte-secret') || request.headers.get('authorization') || '';
    if (supplied !== process.env.FONNTE_WEBHOOK_SECRET) {
      return NextResponse.json({ error: 'Webhook tidak terverifikasi.' }, { status: 401 });
    }
  }

  const rawRemoteJid = String(payload.remoteJid || payload.remotejid || payload.jid || '').trim();
  const rawSender = String(payload.sender || payload.from || payload.phone || payload.device || payload.sender_number || payload.remoteJid || payload.remotejid || '').trim();
  const isGroupMessage = Boolean(
    payload.isGroup ||
    payload.group_id ||
    payload.sender_group ||
    /@g\.us$/i.test(rawRemoteJid) ||
    /^120363/i.test(rawSender.replace(/\D/g, ''))
  );

  if (isGroupMessage) {
    console.log('Pesan grup WhatsApp diabaikan:', rawRemoteJid || rawSender);
    return NextResponse.json({ ok: true, ignored: 'group_message' });
  }

  const sender = normalizePhone(rawSender);
  const text = String(payload.message || payload.text || payload.caption || payload.body || '').trim();
  if (!sender || (!text && !payload.image && !payload.url)) {
    return NextResponse.json({ ok: true });
  }

  console.log('WhatsApp webhook masuk:', { sender, text: text.slice(0, 120), hasMedia: Boolean(payload.image || payload.url) });

  const messageId = String(
    payload.id || payload.message_id || payload.messageId || payload.request_id || payload.requestId || payload.requestid || ''
  ).trim();
  if (messageId) {
    const existingEvent = await prisma.whatsAppWebhookEvent.findUnique({ where: { messageId } });
    if (existingEvent) {
      return NextResponse.json({ ok: true, duplicate: true }, { status: 200 });
    }
  }

  const dedupeId = messageId || (payload.timestamp
    ? crypto.createHash('sha256').update(`${sender}|${text}|${payload.timestamp}`).digest('hex')
    : null);

  if (dedupeId) {
    await prisma.whatsAppWebhookEvent.create({
      data: {
        messageId: dedupeId,
        senderPhone: sender,
        payload,
      },
    }).catch((error) => {
      if (!String(error?.message || '').includes('Unique constraint')) {
        console.error('Gagal mencatat idempotency webhook:', error);
      }
    });
  }

  const variants = phoneVariants(sender);

  let user = await prisma.user.findFirst({
    where: { role: 'ADMIN_KOS', isBlocked: false, phone: { in: variants } },
    select: { id: true, name: true, phone: true, role: true, isBlocked: true },
  });

  if (!user) {
    const activeTenant = await prisma.tenant.findFirst({
      where: {
        status: 'ACTIVE',
        OR: [
          { phone: { in: variants } },
          { booking: { is: { user: { phone: { in: variants } } } } },
        ],
      },
      include: { booking: { include: { user: { select: { id: true, name: true, phone: true, role: true, isBlocked: true } } } } },
    });
    if (activeTenant?.booking?.user && !activeTenant.booking.user.isBlocked) user = activeTenant.booking.user;
    if (!user) {
      const tenantUser = await prisma.user.findFirst({
        where: { id: activeTenant?.booking?.userId, isBlocked: false },
        select: { id: true, name: true, phone: true, role: true, isBlocked: true },
      });
      if (tenantUser) user = tenantUser;
    }
  }

  if (!user) {
    const booking = await prisma.booking.findFirst({
      where: { OR: [{ phone: { in: variants } }, { user: { phone: { in: variants } } }] },
      include: { user: { select: { id: true, name: true, phone: true, role: true, isBlocked: true } } },
      orderBy: { createdAt: 'desc' },
    });
    if (booking?.user && !booking.user.isBlocked) user = booking.user;
  }

  if (!user) {
    user = await prisma.user.findFirst({
      where: { isBlocked: false, phone: { in: variants } },
      select: { id: true, name: true, phone: true, role: true, isBlocked: true },
    });
  }

  if (!user || user.isBlocked) {
    const publicIntent = /^(halo|hai|hello|hi|hey|selamat pagi|selamat siang|selamat sore|selamat malam)[!.\s]*$/i.test(text);
    if (publicIntent) {
      const reply = 'Halo! Senang bisa menyapa Anda. Mau saya bantu mencari kos, menghitung biaya, mengecek kontrak atau tagihan, atau melaporkan kerusakan?';
      await sendWANotification(sender, reply).catch((error) => console.error('Gagal membalas WhatsApp:', error));
      return NextResponse.json({ ok: true, linked: false, intent: 'greeting' });
    }

    await sendWANotification(sender, 'Halo! Silakan sapa saya dengan "Hello" untuk mulai, atau hubungkan nomor Anda ke akun KosGo untuk melihat tagihan dan kontrak.') .catch((error) => console.error('Gagal membalas WhatsApp:', error));
    return NextResponse.json({ ok: true, linked: false });
  }

  const photoUrl = payload.image || payload.url || payload.file || payload.media_url || null;
  if (photoUrl) {
    const tenant = await prisma.tenant.findFirst({
      where: {
        OR: [
          { booking: { is: { userId: user.id } } },
          { phone: { in: variants } },
        ],
      },
    });
    if (!tenant) {
      await sendWANotification(sender, 'Foto tidak dapat dilampirkan karena Anda belum terdaftar sebagai penghuni aktif.').catch(() => {});
      return NextResponse.json({ ok: true, linked: true, ticket: null });
    }
    await triageMaintenancePhoto({
      tenantId: tenant.id,
      reporterId: user.id,
      photoUrls: [String(photoUrl)],
      description: text || 'Laporan kerusakan melalui WhatsApp',
    });
  }

  const propertyMatch = text.match(/(?:\[ID:|ID:|propertyId[:=]?\s*)([A-Za-z0-9_-]+)/i);
  const conversation = await prisma.whatsAppConversation.findUnique({ where: { phone: sender } });
  const propertyId = propertyMatch?.[1] || conversation?.propertyId || null;

  if (propertyMatch?.[1]) {
    await prisma.whatsAppConversation.upsert({
      where: { phone: sender },
      update: { propertyId: propertyMatch[1] },
      create: { phone: sender, propertyId: propertyMatch[1] },
    });
  }

  const prompt = photoUrl
    ? `${text || 'Laporkan kerusakan ini dengan foto terlampir'}. Ini berasal dari WhatsApp dengan foto kerusakan.`
    : text;
  const result = await processAiMessage({ message: prompt, propertyId, sessionUser: user, channel: 'WHATSAPP' });

  await sendWANotification(sender, result.response).catch((error) => console.error('Gagal membalas webhook Fonnte:', error));

  return NextResponse.json({ ok: true, linked: true, intent: result.intent });
}
