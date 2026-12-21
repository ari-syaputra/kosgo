'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Building2, LogIn, X } from 'lucide-react';
import RekomendasiKategoriSection from '@/components/RekomendasiKategoriSection';
import DaftarKosTersediaSection from '@/components/DaftarKosTersediaSection';

const FALLBACK_IMAGE = '/images/kos1.png';

export default function UnitSelectionSection({
  properties = [],
  entryDate = '',
  isFilteredSearch = false,
  userLocation = null,
}) {
  const [galleryModal, setGalleryModal] = useState(null);

  const handleImageError = (e) => {
    if (e.currentTarget.dataset.fallbackApplied) return;
    e.currentTarget.dataset.fallbackApplied = 'true';
    e.currentTarget.src = FALLBACK_IMAGE;
  };

  return (
    <section
      id="pilihan-unit"
      className="py-14 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12"
    >
      

      {isFilteredSearch && properties.length === 0 ? (
        <div className="rounded-3xl border border-emerald-100 bg-emerald-50/60 px-5 py-12 text-center sm:px-8">
          <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Kost belum ditemukan</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">
            Belum ada kost yang sesuai dengan filter ini. Coba ubah lokasi, tipe, atau rentang harganya.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center justify-center rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
          >
            Hapus semua filter
          </Link>
        </div>
      ) : (
        <>
          {userLocation ? (
            <>
              <DaftarKosTersediaSection
                properties={properties}
                entryDate={entryDate}
                onOpenGallery={setGalleryModal}
              />
              <RekomendasiKategoriSection
                properties={properties}
                onOpenGallery={setGalleryModal}
              />
            </>
          ) : (
            <>
              <RekomendasiKategoriSection
                properties={properties}
                onOpenGallery={setGalleryModal}
              />
              <DaftarKosTersediaSection
                properties={properties}
                entryDate={entryDate}
                onOpenGallery={setGalleryModal}
              />
            </>
          )}
        </>
      )}

      {/* Modal Galeri Foto */}
      {galleryModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-3xl rounded-3xl bg-white p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#00a79d]" />
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Galeri Foto — {galleryModal.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setGalleryModal(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {galleryModal.photos.map((src, idx) => (
                <div
                  key={`${src}-${idx}`}
                  className="rounded-2xl overflow-hidden border border-slate-200 aspect-4/3 bg-slate-100"
                >
                  <img
                    src={src}
                    alt={`${galleryModal.title} foto ${idx + 1}`}
                    onError={handleImageError}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00a79d] hover:bg-[#008f86] text-white text-xs font-bold"
              >
                <LogIn className="w-4 h-4" />
                <span>Masuk untuk Pesan Kamar Ini</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}