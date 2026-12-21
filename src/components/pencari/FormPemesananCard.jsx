'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import Image from 'next/image';
import {
  Calendar,
  User,
  Phone,
  Sparkles,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import BookingSuccessCard from '@/components/BookingSuccessCard';
import SuccessNotificationCard from '@/components/SuccessNotificationCard';

const DAYS_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];
const SUCCESS_DURATION_MS = 4000;

function toIsoDate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIsoDate(iso) {
  if (!iso || typeof iso !== 'string') return null;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function formatDateId(iso) {
  const dateObj = parseIsoDate(iso);
  if (!dateObj) return '';
  return dateObj.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export default function FormPemesananCard({
  kost,
  roomStatus,
  defaultDate,
  sessionName,
  onNameChange,
}) {
  const kostTitle = kost?.title || kost?.name || 'Kos';
  const rooms = Array.isArray(kost?.rooms) ? kost.rooms : [];

  const validDefaultDate = parseIsoDate(defaultDate) ? defaultDate : '';
  const initialDate = parseIsoDate(validDefaultDate) || new Date();

  const [form, setForm] = useState({
    fullName: sessionName || '',
    whatsapp: '',
    checkInDate: validDefaultDate,
    durationMonths: '1',
    notes: '',
  });
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(
    new Date(initialDate.getFullYear(), initialDate.getMonth(), 1)
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [successToast, setSuccessToast] = useState(null);
  const [bookingError, setBookingError] = useState('');
  const [selectedRoomId, setSelectedRoomId] = useState(
    () => rooms.find((room) => Number(room.availableRooms) > 0)?.id || ''
  );

  const pickerRef = useRef(null);
  const effectiveFullName = form.fullName || sessionName || '';
  const selectedRoom = rooms.find((room) => room.id === selectedRoomId) || null;
  const hasAvailableRoom = rooms.length
    ? rooms.some((room) => Number(room.availableRooms) > 0)
    : !roomStatus?.isFull;

  const todayIso = useMemo(() => {
    const now = new Date();
    return toIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setIsCalendarOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const daysGrid = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const startWeekday = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    const items = [];
    for (let i = 0; i < startWeekday; i += 1) {
      items.push(null);
    }
    for (let day = 1; day <= totalDays; day += 1) {
      const dateObj = new Date(year, month, day);
      items.push({
        day,
        iso: toIsoDate(dateObj),
      });
    }
    return items;
  }, [viewMonth]);

  const handlePickDate = (iso) => {
    if (!iso || iso < todayIso) return;
    setForm((prev) => ({ ...prev, checkInDate: iso }));
    setIsCalendarOpen(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (name === 'fullName') onNameChange?.(value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBookingError('');
    setBookingSuccess(null);
    setSuccessToast(null);

    if (!hasAvailableRoom) {
      setBookingError('Kamar pada kos ini sudah penuh dan tidak dapat dipesan.');
      return;
    }

    if (rooms.length > 0 && !selectedRoom) {
      setBookingError('Pilih tipe kamar yang tersedia terlebih dahulu.');
      return;
    }

    const finalName = effectiveFullName.trim();
    if (!finalName || !form.whatsapp.trim() || !form.checkInDate) {
      setBookingError(
        'Nama lengkap, nomor WhatsApp, dan tanggal masuk wajib diisi.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          propertyId: kost.id,
          kostId: kost.id,
          roomId: selectedRoom?.id || '',
          startDate: form.checkInDate,
          checkInDate: form.checkInDate,
          fullName: finalName,
          whatsapp: form.whatsapp.trim(),
          durationMonths: Number(form.durationMonths),
          notes: form.notes.trim(),
        }),
      });

      const text = await res.text();
      const payload = text ? JSON.parse(text) : {};

      if (!res.ok) {
        throw new Error(payload.error || 'Gagal mengajukan pemesanan.');
      }

      setBookingSuccess({
        code:
          payload.id ||
          payload.bookingId ||
          'PENDING',
        kostTitle,
        fullName: finalName,
        roomName: selectedRoom?.name || '',
        roomPrice: selectedRoom?.price || kost.price,
        roomImages: selectedRoom?.images || [],
        availableRoomsAtBooking: selectedRoom?.availableRooms ?? null,
        checkInDate: form.checkInDate,
        durationMonths: form.durationMonths,
      });
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayCheckIn = formatDateId(form.checkInDate);

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6">
      <SuccessNotificationCard
        open={Boolean(successToast)}
        key={successToast?.id || 'booking-success-toast'}
        title={successToast?.title || 'Sukses melakukan pemesanan'}
        message={successToast?.message || ''}
        durationMs={SUCCESS_DURATION_MS}
        position="top-right"
        onClose={() => setSuccessToast(null)}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Form Pemesanan Kamar
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Lengkapi data pemesanan untuk{' '}
            <span className="font-semibold text-slate-800">{kostTitle}</span>
          </p>
        </div>
        <span
          className={`self-start sm:self-auto text-xs font-bold px-3.5 py-1.5 rounded-full border ${roomStatus?.badgeClass ||
            'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
        >
          {roomStatus?.label || 'Tersedia'}
        </span>
      </div>

      {rooms.length > 0 && (
        <section className="space-y-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Pilih tipe kamar</h3>
            <p className="mt-1 text-xs text-slate-500">
              Pilih kamar yang tersedia. Harga dan stok mengikuti tipe kamar.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {rooms.map((room) => {
              const availableCount = Number(room.availableRooms || 0);
              const isSelected = selectedRoomId === room.id;
              const coverImage = room.images?.[0] || '/images/kos1.png';

              return (
                <button
                  key={room.id}
                  type="button"
                  disabled={availableCount <= 0}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedRoomId(room.id)}
                  className={`overflow-hidden rounded-xl border text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                    isSelected
                      ? 'border-[#00a79d] ring-2 ring-[#00a79d]/20'
                      : 'border-slate-200 hover:border-emerald-400'
                  }`}
                >
                  <div className="relative aspect-video bg-slate-100">
                    <Image
                      src={coverImage}
                      alt={`Foto ${room.name}`}
                      fill
                      sizes="(max-width: 640px) 100vw, 50vw"
                      className="object-cover"
                    />
                    <span className={`absolute left-2 top-2 rounded-md px-2 py-1 text-[11px] font-bold ${
                      availableCount > 0
                        ? 'bg-emerald-700 text-white'
                        : 'bg-slate-800/85 text-white'
                    }`}>
                      {availableCount > 0 ? `Tersedia ${availableCount}` : 'Penuh'}
                    </span>
                  </div>
                  <div className="space-y-1.5 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-sm text-slate-900">{room.name}</span>
                      <span className="shrink-0 text-xs font-bold text-emerald-700">
                        Rp {Number(room.price || 0).toLocaleString('id-ID')}/bln
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Kapasitas {Number(room.capacity || 1)} orang
                      {room.facilities?.length ? ` · ${room.facilities.join(', ')}` : ''}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
          {selectedRoom?.images?.length > 1 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700">Foto kamar {selectedRoom.name}</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {selectedRoom.images.map((image, index) => (
                  <div
                    key={`${image}-${index}`}
                    className="relative h-20 w-28 shrink-0 overflow-hidden rounded-lg bg-slate-100"
                  >
                    <Image
                      src={image}
                      alt={`Foto ${selectedRoom.name} ${index + 1}`}
                      fill
                      sizes="112px"
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {bookingError && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-xs font-medium">
          {bookingError}
        </div>
      )}

      {bookingSuccess && (
        <BookingSuccessCard
          booking={bookingSuccess}
          onAgree={(item) => {
            const activeItem = item || bookingSuccess;
            setBookingSuccess(null);
            setSuccessToast({
              id: Date.now(),
              title: 'Sukses melakukan pemesanan',
              message: `Pesanan ${activeItem.code} untuk ${activeItem.kostTitle} telah dikirim ke Admin Kos dan menunggu persetujuan.`,
            });
            setForm((prev) => ({
              ...prev,
              whatsapp: '',
              notes: '',
            }));
          }}
          onCancel={() => {
            setBookingSuccess(null);
          }}
        />
      )}

      {!hasAvailableRoom ? (
        <div className="p-6 rounded-2xl bg-red-50/70 border border-red-200 text-center space-y-1.5">
          <p className="text-sm font-bold text-red-700">Kamar Sudah Penuh</p>
          <p className="text-xs text-red-600">
            Seluruh kamar di {kostTitle} sedang terisi. Silakan hubungi pemilik kos via WhatsApp untuk info kamar berikutnya.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Lengkap Pemesan
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  name="fullName"
                  required
                  placeholder="Masukkan nama lengkap"
                  value={effectiveFullName}
                  onChange={handleChange}
                  className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-[#00a79d]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nomor WhatsApp Aktif
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  name="whatsapp"
                  required
                  placeholder="Contoh: 081234567890"
                  value={form.whatsapp}
                  onChange={handleChange}
                  className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-[#00a79d]"
                />
              </div>
            </div>

            {/* Input & Card Kalender Kustom */}
            <div className="relative" ref={pickerRef}>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tanggal Masuk
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-[#00a79d] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  name="checkInDateDisplay"
                  readOnly
                  required
                  placeholder="Pilih tanggal masuk"
                  value={displayCheckIn}
                  onClick={() => setIsCalendarOpen((prev) => !prev)}
                  className={`w-full pl-11 pr-4 py-3 rounded-2xl border text-sm font-medium cursor-pointer transition-all focus:outline-none ${isCalendarOpen
                    ? 'border-[#00a79d] ring-2 ring-[#00a79d]/15 bg-white text-slate-800'
                    : 'border-slate-200 bg-white text-slate-800 placeholder:text-slate-400 hover:border-slate-300'
                    }`}
                />
              </div>

              {isCalendarOpen && (
                <div className="absolute left-0 mt-2 w-full sm:w-80 rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 p-4 z-50 space-y-3">
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                    <p className="text-sm font-bold text-slate-900">
                      {MONTHS_ID[viewMonth.getMonth()]} {viewMonth.getFullYear()}
                    </p>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setViewMonth(
                            (prev) =>
                              new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                          )
                        }
                        aria-label="Bulan sebelumnya"
                        className="p-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-teal-50 hover:text-[#008f86] hover:border-teal-200 transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setViewMonth(
                            (prev) =>
                              new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                          )
                        }
                        aria-label="Bulan berikutnya"
                        className="p-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-teal-50 hover:text-[#008f86] hover:border-teal-200 transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center">
                    {DAYS_SHORT.map((d) => (
                      <span
                        key={d}
                        className="text-[11px] font-bold text-slate-400 py-1"
                      >
                        {d}
                      </span>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center">
                    {daysGrid.map((item, index) => {
                      if (!item) {
                        return <div key={`blank-${index}`} className="h-9" />;
                      }

                      const isPast = item.iso < todayIso;
                      const isSelected = item.iso === form.checkInDate;
                      const isToday = item.iso === todayIso;

                      return (
                        <button
                          key={item.iso}
                          type="button"
                          disabled={isPast}
                          onClick={() => handlePickDate(item.iso)}
                          className={`h-9 w-full rounded-xl text-xs transition-colors ${isPast
                            ? 'text-slate-300 cursor-not-allowed'
                            : isSelected
                              ? 'bg-[#00a79d] text-white font-bold shadow-2xs cursor-pointer'
                              : isToday
                                ? 'border border-[#00a79d] bg-teal-50 text-[#008f86] font-bold hover:bg-teal-100 cursor-pointer'
                                : 'text-slate-700 font-medium hover:bg-teal-50 hover:text-[#008f86] cursor-pointer'
                            }`}
                        >
                          {item.day}
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setForm((prev) => ({ ...prev, checkInDate: '' }));
                        setIsCalendarOpen(false);
                      }}
                      className="font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      Hapus
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePickDate(todayIso)}
                      className="font-bold text-[#008f86] hover:underline cursor-pointer"
                    >
                      Hari Ini
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Durasi Sewa
              </label>
              <select
                name="durationMonths"
                value={form.durationMonths}
                onChange={handleChange}
                className="w-full px-3.5 py-3 rounded-2xl border border-slate-200 text-sm text-slate-800 bg-white focus:outline-none focus:border-[#00a79d]"
              >
                <option value="1">1 Bulan</option>
                <option value="3">3 Bulan</option>
                <option value="6">6 Bulan</option>
                <option value="12">12 Bulan</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Catatan Tambahan (Opsional)
            </label>
            <div className="relative">
              <MessageSquare className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
              <textarea
                name="notes"
                rows={3}
                placeholder="Catatan tambahan untuk pemilik kos..."
                value={form.notes}
                onChange={handleChange}
                className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-[#00a79d]"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting || !hasAvailableRoom}
              className="w-full sm:w-auto sm:min-w-[260px] py-3.5 px-8 rounded-2xl bg-[#00a79d] hover:bg-[#008f86] disabled:bg-slate-300 text-white text-sm font-bold shadow-md transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {isSubmitting ? 'Mengirim Pemesanan...' : 'Pesan Kamar Sekarang'}
              </span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}