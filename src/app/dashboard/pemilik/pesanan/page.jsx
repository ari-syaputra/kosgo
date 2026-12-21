import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import {
  ClipboardList,
  Check,
  X,
  Calendar,
  Building2,
  User,
} from 'lucide-react';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { decideBooking } from '@/lib/booking-decision';

export const dynamic = 'force-dynamic';

const OWNER_ROLES = ['ADMIN_KOS', 'PEMILIK'];

async function getOwnerBookings(ownerId) {
  return prisma.booking.findMany({
    where: {
      property: {
        ownerId,
      },
    },
    include: {
      property: {
        select: {
          id: true,
          title: true,
          city: true,
          price: true,
        },
      },
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
}

export default async function KelolaPesananPage({ searchParams }) {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');

  const isOwner = OWNER_ROLES.includes(session.user.role);
  if (!isOwner) redirect('/dashboard/pengguna');

  const resolvedParams = await searchParams;
  const activeFilter = resolvedParams?.status || 'ALL';
  const actionError = resolvedParams?.error;
  const actionNotice = resolvedParams?.notice;

  const bookings = await getOwnerBookings(session.user.id);

  const totalCount = bookings.length;
  const pendingCount = bookings.filter((b) => b.status === 'PENDING').length;
  const approvedCount = bookings.filter((b) => b.status === 'APPROVED').length;

  const filteredBookings =
    activeFilter === 'ALL'
      ? bookings
      : bookings.filter((b) => b.status === activeFilter);

  async function updateBookingStatus(formData) {
    'use server';
    const currentSession = await auth();
    if (!currentSession?.user?.id) redirect('/login');

    if (!OWNER_ROLES.includes(currentSession.user.role)) {
      return;
    }

    const bookingId = String(formData.get('bookingId') || '').trim();
    const nextStatus = String(formData.get('nextStatus') || '').toUpperCase();
    const rejectionReason = String(formData.get('rejectionReason') || '');

    if (!bookingId || !['APPROVED', 'REJECTED'].includes(nextStatus)) {
      redirect('/dashboard/pemilik/pesanan?error=invalid');
    }

    const result = await decideBooking({
      bookingId,
      ownerId: currentSession.user.id,
      status: nextStatus,
      rejectionReason,
    });

    if (result.error) {
      const errorKey = result.error.includes('wajib')
        ? 'reason'
        : result.error.includes('kamar kosong')
          ? 'stock'
          : result.error.toLowerCase().includes('harga')
            ? 'price'
            : 'processed';
      redirect(`/dashboard/pemilik/pesanan?error=${errorKey}`);
    }

    revalidatePath('/dashboard/pemilik/pesanan');
    revalidatePath('/dashboard/pemilik');
    revalidatePath('/dashboard/pemilik/penghuni');
    revalidatePath('/dashboard/pengguna/booking');
    redirect('/dashboard/pemilik/pesanan?notice=updated');
  }

  const getStatusMeta = (status) => {
    if (status === 'APPROVED') {
      return {
        label: 'Diterima',
        className: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
      };
    }
    if (status === 'REJECTED' || status === 'CANCELLED') {
      return {
        label: status === 'CANCELLED' ? 'Dibatalkan' : 'Ditolak',
        className: 'bg-rose-100 text-rose-800 border border-rose-200',
      };
    }
    return {
      label: 'Menunggu Persetujuan',
      className: 'bg-amber-100 text-amber-800 border border-amber-200',
    };
  };

  const filters = [
    { key: 'ALL', label: `Semua (${totalCount})` },
    { key: 'PENDING', label: `Menunggu (${pendingCount})` },
    { key: 'APPROVED', label: `Diterima (${approvedCount})` },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Manajemen Sewa
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Kelola Pesanan Masuk
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Tinjau permintaan sewa kamar kos, setujui pesanan masuk, dan pantau status penyewa.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 border border-emerald-200/70">
            <ClipboardList className="h-4 w-4 text-emerald-600" />
            <span>{pendingCount} Menunggu Konfirmasi</span>
          </div>
        </header>
      </div>

      {(actionError || actionNotice) && (
        <p
          role="status"
          className={`rounded-lg border px-4 py-3 text-sm font-medium ${
            actionError
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {actionError === 'reason' && 'Tuliskan alasan sebelum menolak pesanan.'}
          {actionError === 'stock' && 'Kamar kosong sudah habis; pesanan belum disetujui.'}
          {actionError === 'price' && 'Harga properti belum diatur; pesanan belum disetujui dan tagihan belum dibuat.'}
          {actionError === 'processed' && 'Pesanan sudah diproses atau tidak ditemukan.'}
          {actionError === 'invalid' && 'Data pesanan tidak valid.'}
          {actionNotice === 'updated' && 'Status pesanan berhasil diperbarui.'}
        </p>
      )}

      {/* Filter Tab */}
      <div className="flex flex-wrap items-center gap-2">
        {filters.map((tab) => {
          const isActive = activeFilter === tab.key;
          const href =
            tab.key === 'ALL'
              ? '/dashboard/pemilik/pesanan'
              : `/dashboard/pemilik/pesanan?status=${tab.key}`;

          return (
            <Link
              key={tab.key}
              href={href}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {/* Daftar Pesanan */}
      {filteredBookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-2xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <ClipboardList className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-base font-bold text-slate-900">
            Belum Ada Pesanan Masuk
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            {activeFilter === 'ALL'
              ? 'Pesanan kamar dari pencari kos akan muncul di sini setelah ada pengajuan sewa.'
              : `Tidak ada pesanan dengan status ${activeFilter} saat ini.`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => {
            const amount = Number(booking.property?.price || 0);
            const checkInText = booking.startDate
              ? new Date(booking.startDate).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : 'Menunggu jadwal';

            const statusMeta = getStatusMeta(booking.status);

            return (
              <div
                key={booking.id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                      <User className="h-4 w-4 text-emerald-600" />
                      <span>{booking.fullName || booking.user?.name || 'Calon Penyewa'}</span>
                    </span>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusMeta.className}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                      <Building2 className="h-3.5 w-3.5 text-emerald-600" />
                      <span>{booking.property?.title || 'Properti Kos'}</span>
                    </span>

                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      <span>Rencana masuk: {checkInText}</span>
                    </span>
                    <span>Durasi: {booking.durationMonths || 1} bulan</span>
                  </div>

                  {(booking.user?.email || booking.phone || booking.user?.phone) && (
                    <p className="text-xs text-slate-400">
                      Kontak: {[booking.phone || booking.user?.phone, booking.user?.email].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 lg:border-t-0 lg:pt-0 lg:justify-end">
                  <div className="text-left lg:text-right">
                    <p className="text-[11px] font-medium text-slate-500">
                      Harga Sewa / Bulan
                    </p>
                    <p className="text-base font-extrabold text-slate-900">
                      Rp {amount.toLocaleString('id-ID')}
                    </p>
                  </div>

                  {booking.status === 'PENDING' && (
                    <div className="flex items-center gap-2">
                      <form action={updateBookingStatus} className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-end">
                        <input
                          type="hidden"
                          name="bookingId"
                          value={booking.id}
                        />
                        <input
                          type="hidden"
                          name="nextStatus"
                          value="APPROVED"
                        />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Setujui</span>
                        </button>
                      </form>

                      <form action={updateBookingStatus}>
                        <input
                          type="hidden"
                          name="bookingId"
                          value={booking.id}
                        />
                        <input
                          type="hidden"
                          name="nextStatus"
                          value="REJECTED"
                        />
                        <label className="min-w-52 flex-1 text-[11px] font-semibold text-slate-600">
                          Alasan penolakan
                          <textarea
                            name="rejectionReason"
                            required
                            maxLength={600}
                            rows={2}
                            placeholder="Contoh: kamar sudah terisi"
                            className="mt-1 block w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-normal text-slate-800 outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
                          />
                        </label>
                        <button
                          type="submit"
                          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Tolak</span>
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}