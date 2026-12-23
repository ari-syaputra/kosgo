import { NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';

function normalizePhone(phone) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
  return digits;
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const phone = normalizePhone(body.phone);
  const code = String(body.code || '').trim();
  if (!/^\d{6}$/.test(code)) return NextResponse.json({ error: 'Kode OTP harus 6 digit.' }, { status: 400 });

  const codeHash = crypto.createHash('sha256').update(code).digest('hex');
  const otp = await prisma.whatsappOtp.findFirst({
    where: {
      phone,
      codeHash,
      consumedAt: null,
      expiresAt: { gt: new Date() },
    },
    include: { user: { select: { id: true, name: true, role: true, phone: true } } },
  });
  if (!otp) return NextResponse.json({ error: 'Kode OTP salah atau sudah kedaluwarsa.' }, { status: 401 });

  await prisma.whatsappOtp.update({ where: { id: otp.id }, data: { consumedAt: new Date() } });
  return NextResponse.json({ ok: true, user: otp.user, linked: true });
}
