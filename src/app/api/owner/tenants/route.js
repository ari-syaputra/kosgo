import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { createRentPaymentSchedule } from '@/lib/rent-payment-schedule';

const OWNER_ROLES = new Set(['ADMIN_KOS', 'PEMILIK']);

async function getOwnerId() {
  const session = await auth();
  if (!session?.user?.id) return { error: 'Silakan masuk terlebih dahulu.', status: 401 };
  if (!OWNER_ROLES.has(session.user.role)) return { error: 'Akses hanya untuk admin kos.', status: 403 };
  return { ownerId: session.user.id };
}

export async function GET() {
  const access = await getOwnerId();
  if (access.error) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  try {
    const tenants = await prisma.tenant.findMany({
      where: { ownerId: access.ownerId },
      include: {
        property: { select: { id: true, title: true } },
        payments: { orderBy: { dueDate: 'asc' } },
      },
      orderBy: [{ status: 'asc' }, { fullName: 'asc' }],
    });

    return NextResponse.json({ tenants });
  } catch (error) {
    console.error('Gagal memuat penghuni dan pembayaran:', error);
    return NextResponse.json(
      { error: 'Data penghuni gagal dimuat. Periksa koneksi database.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const access = await getOwnerId();
  if (access.error) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const body = await request.json().catch(() => null);
  const propertyId = String(body?.propertyId || '').trim();
  const fullName = String(body?.fullName || '').trim();
  const phone = String(body?.phone || '').trim();
  const email = String(body?.email || '').trim().toLowerCase();
  const roomName = String(body?.roomName || '').trim();
  const monthlyRent = Number(body?.monthlyRent);
  const paymentDueDay = Number(body?.paymentDueDay);
  const moveInDate = new Date(body?.moveInDate);
  const phoneDigits = phone.replace(/\D/g, '');

  if (
    !propertyId ||
    fullName.length < 2 ||
    fullName.length > 191 ||
    phoneDigits.length < 8 ||
    phoneDigits.length > 15 ||
    !/^\+?[0-9\s()-]+$/.test(phone) ||
    !Number.isInteger(monthlyRent) ||
    monthlyRent < 1 ||
    monthlyRent > 2147483647 ||
    !Number.isInteger(paymentDueDay) ||
    paymentDueDay < 1 ||
    paymentDueDay > 28 ||
    Number.isNaN(moveInDate.getTime()) ||
    (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
  ) {
    return NextResponse.json({ error: 'Periksa kembali data penghuni dan tagihan.' }, { status: 400 });
  }

  const property = await prisma.property.findFirst({
    where: { id: propertyId, ownerId: access.ownerId },
    select: { id: true },
  });
  if (!property) {
    return NextResponse.json({ error: 'Properti tidak ditemukan.' }, { status: 404 });
  }

  const tenant = await prisma.$transaction(async (transaction) => {
    const created = await transaction.tenant.create({
      data: {
        ownerId: access.ownerId,
        propertyId,
        fullName,
        phone,
        email: email || null,
        roomName: roomName || null,
        monthlyRent,
        moveInDate,
        paymentDueDay,
      },
    });

    await transaction.rentPayment.createMany({
      data: createRentPaymentSchedule({
        moveInDate,
        dueDay: paymentDueDay,
        amount: monthlyRent,
      }).map((payment) => ({
        ...payment,
        tenantId: created.id,
      })),
    });

    return created;
  });

  return NextResponse.json({ tenant }, { status: 201 });
}