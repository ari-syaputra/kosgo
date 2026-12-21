import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';

const OWNER_ROLES = ['ADMIN_KOS', 'PEMILIK'];

export async function GET(req) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Silakan login terlebih dahulu.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const scope = searchParams.get('scope');
    const isOwner = OWNER_ROLES.includes(session.user.role);

    if (!isOwner && scope !== 'mine') {
      return NextResponse.json(
        { error: 'Hanya Admin Kos yang dapat melihat daftar pesanan masuk.' },
        { status: 403 }
      );
    }

    const whereClause =
      scope === 'mine' || !isOwner
        ? { userId: session.user.id }
        : {
            property: {
              ownerId: session.user.id,
            },
          };

    const bookings = await prisma.booking.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        property: {
          select: {
            id: true,
            title: true,
            city: true,
            address: true,
            price: true,
            availableRooms: true,
            images: {
              orderBy: { sortOrder: 'asc' },
              take: 1,
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({ bookings }, { status: 200 });
  } catch (error) {
    console.error('GET /api/bookings error:', error);
    return NextResponse.json(
      { error: 'Gagal memuat data pesanan.', detail: error?.message },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Silakan login terlebih dahulu untuk mengajukan pemesanan.' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const propertyId = String(body.propertyId || body.kostId || '').trim();
    const roomId = String(body.roomId || '').trim();
    const rawDate = body.startDate || body.checkInDate;

    if (!propertyId || !rawDate) {
      return NextResponse.json(
        { error: 'Properti dan tanggal masuk wajib diisi.' },
        { status: 400 }
      );
    }

    const startDate = new Date(rawDate);
    if (Number.isNaN(startDate.getTime())) {
      return NextResponse.json(
        { error: 'Format tanggal masuk tidak valid.' },
        { status: 400 }
      );
    }

    const fullName = String(body.fullName || session.user.name || '').trim();
    const phone = String(body.whatsapp || body.phone || session.user.phone || '').trim();
    const durationMonths = Number(body.durationMonths || 1);
    const phoneDigits = phone.replace(/\D/g, '');
    if (
      fullName.length < 2 ||
      fullName.length > 191 ||
      !/^\+?[0-9\s()-]+$/.test(phone) ||
      phoneDigits.length < 8 ||
      phoneDigits.length > 15 ||
      ![1, 3, 6, 12].includes(durationMonths)
    ) {
      return NextResponse.json(
        { error: 'Nama, nomor WhatsApp, atau durasi sewa tidak valid.' },
        { status: 400 }
      );
    }

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      select: {
        id: true,
        title: true,
        availableRooms: true,
        price: true,
        rooms: { select: { id: true } },
      },
    });

    if (!property) {
      return NextResponse.json(
        { error: 'Data properti tidak ditemukan di tabel Property.' },
        { status: 404 }
      );
    }

    if (property.rooms.length > 0 && !roomId) {
      return NextResponse.json(
        { error: 'Silakan pilih tipe kamar terlebih dahulu.' },
        { status: 400 }
      );
    }

    const selectedRoom = roomId
      ? await prisma.room.findFirst({
          where: { id: roomId, propertyId },
          select: {
            id: true,
            name: true,
            price: true,
            availableRooms: true,
            images: {
              select: { url: true },
              orderBy: { sortOrder: 'asc' },
            },
          },
        })
      : null;

    if (roomId && !selectedRoom) {
      return NextResponse.json(
        { error: 'Tipe kamar tidak ditemukan untuk properti ini.' },
        { status: 404 }
      );
    }

    if (selectedRoom && selectedRoom.availableRooms <= 0) {
      return NextResponse.json(
        { error: 'Tipe kamar yang dipilih sudah penuh.' },
        { status: 409 }
      );
    }

    if (!selectedRoom && typeof property.availableRooms === 'number' && property.availableRooms <= 0) {
      return NextResponse.json(
        { error: 'Kamar pada properti ini sudah penuh.' },
        { status: 409 }
      );
    }

    const booking = await prisma.booking.create({
      data: {
        userId: session.user.id,
        propertyId: property.id,
        roomId: selectedRoom?.id || null,
        roomName: selectedRoom?.name || null,
        roomPrice: selectedRoom?.price ?? null,
        roomImages: selectedRoom ? selectedRoom.images.map((image) => image.url) : undefined,
        availableRoomsAtBooking: selectedRoom?.availableRooms ?? null,
        fullName,
        phone,
        durationMonths,
        startDate,
        status: 'PENDING',
      },
      include: {
        property: {
          select: { id: true, title: true },
        },
      },
    });

    await prisma.propertyInteraction.create({
      data: {
        propertyId: property.id,
        userId: session.user.id,
        type: 'BOOKING_SUBMITTED',
      },
    }).catch((error) => {
      console.error('Gagal mencatat interaksi booking:', error);
    });

    return NextResponse.json(
      {
        id: booking.id,
        bookingId: booking.id,
        status: booking.status,
        booking,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/bookings error:', error);
    return NextResponse.json(
      { error: 'Terjadi kesalahan saat menyimpan pemesanan.', detail: error?.message },
      { status: 500 }
    );
  }
}