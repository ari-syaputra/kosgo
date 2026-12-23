import { NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { sendWANotification } from '@/lib/whatsapp';

function normalizePhone(phone) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
  return digits;
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const phone = normalizePhone(body.phone);
  if (phone.length < 8 || phone.length > 15) {
    return NextResponse.json({ error: 'Nomor WhatsApp tidak valid.' }, { status: 400 });
  }

  const user = await prisma.user.findFirst({
    where: {
      OR: [{ phone }, { phone: `0${phone.slice(2)}` }, { phone: `+${phone}` }],
    },
  });
  if (!user) return NextResponse.json({ error: 'Nomor belum terdaftar pada akun KosGo.' }, { status: 404 });

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const codeHash = crypto.createHash('sha256').update(code).digest('hex');
  await prisma.whatsappOtp.updateMany({
    where: { userId: user.id, phone, consumedAt: null },
    data: { consumedAt: new Date() },
  });
  await prisma.whatsappOtp.create({
    data: {
      userId: user.id,
      phone,
      codeHash,
      purpose: 'LOGIN',
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    },
  });

  await sendWANotification(phone, `Kode verifikasi KosGo Anda adalah ${code}. Berlaku 10 menit. Jangan bagikan kode ini kepada siapa pun.`);
  return NextResponse.json({ ok: true, message: 'Kode OTP dikirim ke WhatsApp terdaftar.' });
}
