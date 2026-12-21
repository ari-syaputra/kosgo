import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { decideBooking } from '@/lib/booking-decision';

const OWNER_ROLES = ['ADMIN_KOS', 'PEMILIK'];

export async function PATCH(req, { params }) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Silakan login terlebih dahulu.' },
        { status: 401 }
      );
    }

    if (!OWNER_ROLES.includes(session.user.role)) {
      return NextResponse.json(
        { error: 'Hanya Admin Kos yang dapat menyetujui pemesanan.' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const bookingId = String(id || '').trim();
    if (!bookingId) {
      return NextResponse.json(
        { error: 'ID pemesanan tidak valid.' },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const rawStatus = String(body?.status || '').toUpperCase();
    const nextStatus =
      rawStatus === 'DITERIMA' || rawStatus === 'APPROVED' || rawStatus === 'CONFIRMED'
        ? 'APPROVED'
        : rawStatus === 'REJECTED' || rawStatus === 'DITOLAK'
          ? 'REJECTED'
          : null;

    if (!nextStatus) {
      return NextResponse.json(
        { error: 'Status pemesanan tidak valid.' },
        { status: 400 }
      );
    }

    const result = await decideBooking({
      bookingId,
      ownerId: session.user.id,
      status: nextStatus,
      rejectionReason: String(body?.rejectionReason || ''),
    });

    if (result.error) {
      const status = result.error.includes('wajib')
        ? 400
        : result.error.includes('kamar kosong')
          ? 409
          : 404;
      return NextResponse.json({ error: result.error }, { status });
    }

    const updated = result.booking;

    return NextResponse.json(
      {
        id: updated.id,
        status: updated.status,
        booking: updated,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('PATCH /api/bookings/[id] error:', error);
    return NextResponse.json(
      { error: 'Gagal memperbarui status pemesanan.', detail: error?.message },
      { status: 500 }
    );
  }
}