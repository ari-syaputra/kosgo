'use client';

import React, { useState, useRef } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import PenggunaNavbar from '@/components/pencari/PenggunaNavbar';
import DetailKostCard from '@/components/pencari/DetailKostCard';
import LokasiPemilikCard from '@/components/pencari/LokasiPemilikCard';
import FormPemesananCard from '@/components/pencari/FormPemesananCard';
import PropertyInteractionTracker from '@/components/analytics/PropertyInteractionTracker';
import { ArrowLeft, XCircle, AlertTriangle, DoorOpen } from 'lucide-react';

function getRoomAvailability(kost) {
  if (!kost) {
    return {
      isFull: false,
      isLastRoom: false,
      label: 'Tersedia',
      description: 'Kamar siap dipesan',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  }

  if (typeof kost.availableRooms === 'number' && Number.isFinite(kost.availableRooms)) {
    if (kost.availableRooms <= 0) {
      return {
        isFull: true,
        isLastRoom: false,
        label: 'Sudah Penuh (0 Kamar)',
        description: 'Seluruh kamar pada kos ini sedang terisi penuh.',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
      };
    }
    if (kost.availableRooms === 1) {
      return {
        isFull: false,
        isLastRoom: true,
        label: 'Tinggal 1 Kamar Tersisa!',
        description: 'Hanya tersisa 1 kamar kosong, segera lakukan pemesanan.',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
      };
    }
    return {
      isFull: false,
      isLastRoom: false,
      label: `Tersedia ${kost.availableRooms} Kamar`,
      description: `Masih tersedia ${kost.availableRooms} kamar kosong yang siap dihuni.`,
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  }

  const rawText = String(kost.remaining || '').trim();
  const lower = rawText.toLowerCase();

  if (lower.includes('penuh') || lower.includes('habis') || lower === '0') {
    return {
      isFull: true,
      isLastRoom: false,
      label: rawText || 'Sudah Penuh',
      description: 'Seluruh kamar pada kos ini sedang terisi penuh.',
      badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    };
  }

  const numMatch = rawText.match(/\d+/);
  if (numMatch && Number(numMatch[0]) === 1) {
    return {
      isFull: false,
      isLastRoom: true,
      label: rawText || 'Tinggal 1 Kamar',
      description: 'Hanya tersisa 1 kamar kosong, segera lakukan pemesanan.',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
    };
  }

  return {
    isFull: false,
    isLastRoom: false,
    label: rawText || 'Kamar Tersedia',
    description: rawText
      ? `Status saat ini: ${rawText}. Silakan lengkapi form pemesanan di bawah.`
      : 'Kamar masih tersedia dan siap dipesan.',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
}

class SectionErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Gagal merender komponen detail kos.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-800 space-y-1">
          <p className="text-sm font-bold">Terjadi kesalahan tampilan</p>
          <p className="text-xs">{this.state.message}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function DetailKostClient({ kost, defaultDate = '' }) {
  const { data: session } = useSession();
  const bookingSectionRef = useRef(null);
  const [senderName, setSenderName] = useState('');

  if (!kost) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <PenggunaNavbar />
        <div className="flex-1 max-w-2xl mx-auto px-6 py-20 text-center space-y-4">
          <h1 className="text-2xl font-extrabold text-slate-900">
            Data Kos Tidak Ditemukan
          </h1>
          <p className="text-sm text-slate-500">
            Kos yang Anda pilih mungkin tidak tersedia atau tautan tidak valid.
          </p>
          <div className="pt-2">
            <Link
              href="/dashboard/pengguna"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-bold shadow-2xs hover:bg-emerald-700 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Daftar Kos</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const normalizedKost = {
    ...kost,
    title: kost.title || kost.name || 'Properti Kos',
    location: kost.location || kost.address || 'Lokasi kos',
    images:
      Array.isArray(kost.images) && kost.images.length > 0
        ? kost.images
        : kost.image
          ? [kost.image]
          : ['/images/kos1.png'],
    rooms: Array.isArray(kost.rooms) ? kost.rooms : [],
  };

  const roomStatus = getRoomAvailability(normalizedKost);
  const activeSenderName = senderName || session?.user?.name || '';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      <PropertyInteractionTracker propertyId={normalizedKost.id} />
      <PenggunaNavbar />

      <main className="flex-1 pt-6 pb-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-2xs">
            <Link
              href="/dashboard/pengguna"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 transition-all"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Kembali ke Daftar Kos</span>
            </Link>

            <div
              className={`inline-flex items-center gap-2 text-xs font-bold px-3.5 py-2 rounded-xl border ${roomStatus.badgeClass}`}
            >
              {roomStatus.isFull ? (
                <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
              ) : roomStatus.isLastRoom ? (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              ) : (
                <DoorOpen className="w-4 h-4 text-emerald-600 shrink-0" />
              )}
              <span>{roomStatus.label}</span>
            </div>
          </div>

          <SectionErrorBoundary>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 order-2 lg:order-1 space-y-6">
                <LokasiPemilikCard
                  kost={normalizedKost}
                  senderName={activeSenderName}
                />
              </div>

              <div className="lg:col-span-7 order-1 lg:order-2 space-y-6">
                <DetailKostCard
                  kost={normalizedKost}
                  roomStatus={roomStatus}
                  onScrollToBooking={() =>
                    bookingSectionRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start',
                    })
                  }
                />
              </div>
            </div>

            <section ref={bookingSectionRef} className="pt-2 scroll-mt-20">
              <FormPemesananCard
                kost={normalizedKost}
                roomStatus={roomStatus}
                defaultDate={defaultDate}
                sessionName={session?.user?.name || ''}
                onNameChange={setSenderName}
              />
            </section>
          </SectionErrorBoundary>
        </div>
      </main>
    </div>
  );
}