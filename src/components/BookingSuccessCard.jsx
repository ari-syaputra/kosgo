'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  CheckCircle2,
  Check,
  X,
  Calendar,
  Clock,
  User,
  Loader2,
} from 'lucide-react';

function formatDisplayDate(value) {
  if (!value) return '-';
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    const [y, m, d] = String(value).split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    if (!Number.isNaN(dateObj.getTime())) {
      return dateObj.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });
    }
  }
  return String(value);
}

export default function BookingSuccessCard({
  booking,
  onAgree,
  onCancel,
  bookingsHref = '/dashboard/pengguna/booking',
  isConfirming = false,
}) {
  const bookingKey = booking ? `${booking.id ?? ''}-${booking.code ?? ''}` : '';
  const [isAgreed, setIsAgreed] = useState(false);
  const [trackedKey, setTrackedKey] = useState(bookingKey);

  if (bookingKey !== trackedKey) {
    setTrackedKey(bookingKey);
    setIsAgreed(false);
  }

  useEffect(() => {
    if (!booking) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isConfirming) {
        setIsAgreed(false);
        onCancel?.(booking);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [booking, isConfirming, onCancel]);

  if (!booking) return null;

  const handleAgree = async () => {
    if (isConfirming) return;
    await onAgree?.(booking);
    setIsAgreed(true);
  };

  const handleCancel = () => {
    if (isConfirming) return;
    setIsAgreed(false);
    onCancel?.(booking);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-success-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-slate-950 shadow-xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
        {/* Header & Ikon Keberhasilan */}
        <div className="flex flex-col items-center text-center space-y-2.5">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>

          <div className="space-y-1">
            <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
              {isAgreed
                ? 'Sukses Melakukan Pemesanan'
                : 'Pengajuan Pemesanan Berhasil'}
            </span>
            <h3
              id="booking-success-title"
              className="text-lg font-bold tracking-tight text-slate-900"
            >
              {isAgreed
                ? 'Sukses Melakukan Pemesanan!'
                : 'Konfirmasi Pemesanan Kamar'}
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              {isAgreed
                ? 'Pemesanan Anda telah dikonfirmasi. Silakan cek detail atau pantau statusnya di halaman Pesanan Saya.'
                : 'Klik Setuju untuk menyatakan sukses melakukan pemesanan atau Batal untuk menutup.'}
            </p>
          </div>
        </div>

        {/* Ringkasan Detail Pemesanan */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between border-b border-slate-200/70 pb-2">
            <span className="text-slate-500">Kode Pesanan</span>
            <span className="font-mono font-bold text-slate-900">
              {booking.code || '-'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Properti</span>
            <span className="font-semibold text-slate-900 text-right truncate max-w-[220px]">
              {booking.kostTitle || '-'}
            </span>
          </div>

          {booking.roomName && (
            <div className="space-y-2 border-y border-slate-200/70 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Tipe kamar</span>
                <span className="font-semibold text-slate-900 text-right">
                  {booking.roomName}
                </span>
              </div>
              {Array.isArray(booking.roomImages) && booking.roomImages.length > 0 && (
                <div className="flex gap-2 overflow-x-auto">
                  {booking.roomImages.map((image, index) => (
                    <Image
                      key={`${image}-${index}`}
                      src={image}
                      alt={`Foto ${booking.roomName} ${index + 1}`}
                      width={80}
                      height={56}
                      sizes="80px"
                      className="h-14 w-20 shrink-0 rounded-lg object-cover"
                    />
                  ))}
                </div>
              )}
              <p className="text-right font-semibold text-emerald-700">
                Rp {Number(booking.roomPrice || 0).toLocaleString('id-ID')} / bulan
              </p>
              {booking.availableRoomsAtBooking !== null && booking.availableRoomsAtBooking !== undefined && (
                <p className="text-right text-[11px] text-slate-500">
                  Tersedia saat dipesan: {booking.availableRoomsAtBooking} kamar
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <User className="h-3.5 w-3.5 text-slate-400" />
              Pemesan
            </span>
            <span className="font-medium text-slate-800">
              {booking.fullName || '-'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              Tanggal Masuk
            </span>
            <span className="font-medium text-slate-800">
              {formatDisplayDate(booking.checkInDate)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              Durasi Sewa
            </span>
            <span className="font-medium text-slate-800">
              {booking.durationMonths || 1} Bulan
            </span>
          </div>
        </div>

        {/* Tombol Aksi: Batal & Setuju */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            disabled={isConfirming}
            onClick={handleCancel}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4 text-rose-500" />
            <span>Batal</span>
          </button>

          <button
            type="button"
            disabled={isConfirming}
            onClick={handleAgree}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#00a79d] px-4 text-xs font-semibold text-white hover:bg-[#008f86] disabled:opacity-60 transition-colors shadow-2xs cursor-pointer"
          >
            {isConfirming ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            <span>{isConfirming ? 'Memproses...' : 'Setuju'}</span>
          </button>
        </div>

        {/* Status & Navigasi Setelah Disetujui */}
        {isAgreed && (
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-emerald-700">
              Sukses melakukan pemesanan
            </span>
            <Link
              href={bookingsHref}
              className="font-bold text-[#008f86] hover:underline shrink-0"
            >
              Lihat Pesanan Saya →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}