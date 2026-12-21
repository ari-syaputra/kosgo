import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';

const OWNER_ROLES = new Set(['ADMIN_KOS', 'PEMILIK']);

export async function PATCH(_request, { params }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
  }
  if (!OWNER_ROLES.has(session.user.role)) {
    return NextResponse.json({ error: 'Akses hanya untuk admin kos.' }, { status: 403 });
  }

  const { id } = await params;
  const payment = await prisma.rentPayment.findFirst({
    where: { id, tenant: { ownerId: session.user.id } },
    select: { id: true, status: true },
  });
  if (!payment) {
    return NextResponse.json({ error: 'Tagihan tidak ditemukan.' }, { status: 404 });
  }
  if (payment.status === 'PAID') {
    return NextResponse.json({ error: 'Tagihan ini sudah tercatat lunas.' }, { status: 409 });
  }

  const updatedPayment = await prisma.rentPayment.update({
    where: { id: payment.id },
    data: { status: 'PAID', paidAt: new Date() },
  });

  return NextResponse.json({ payment: updatedPayment });
}