'use client';

import Link from 'next/link';
import {
  MapPin,
  Images,
  LogIn,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

const FALLBACK_IMAGE = '/images/kos1.png';

function formatRupiah(value, fallback = 850000) {
  const num = Number(value || 0);
  const valid = Number.isFinite(num) && num > 0 ? num : fallback;
  return valid.toLocaleString('id-ID');
}

export default function KostInfoCard({
  variant = 'listing', // 'recommendation' | 'listing'
  badgeLabel,
  badgeClass = 'bg-teal-50 text-teal-700 border-teal-200',
  BadgeIcon,
  title,
  subtitle,
  highlight,
  location,
  price,
  fallbackPrice = 850000,
  priceLabel = 'Mulai Dari',
  availableRooms = 0,
  distanceKm,
  photos = [],
  ctaHref = '/login',
  ctaLabel = 'Pesan',
  compact = false,
  onOpenGallery,
}) {
  const safePhotos =
    Array.isArray(photos) && photos.length > 0
      ? photos.filter((u) => typeof u === 'string' && u.trim().length > 0)
      : [FALLBACK_IMAGE];

  const coverImage = safePhotos[0] || FALLBACK_IMAGE;
  const isAvailable = Number(availableRooms) > 0;

  const handleImageError = (e) => {
    if (e.currentTarget.dataset.fallbackApplied) return;
    e.currentTarget.dataset.fallbackApplied = 'true';
    e.currentTarget.src = FALLBACK_IMAGE;
  };

  return (
    <article className="rounded-3xl border border-slate-200/80 bg-white overflow-hidden shadow-2xs flex flex-col justify-between">
      <div>
        {/* Foto Cover & Tombol Galeri */}
        <div className="relative aspect-16/10 bg-slate-100 overflow-hidden group">
          <img
            src={coverImage}
            alt={title}
            onError={handleImageError}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />

          {badgeLabel && (
            <span
              className={`absolute top-3 left-3 inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${badgeClass}`}
            >
              {BadgeIcon && <BadgeIcon className="w-3 h-3" />}
              <span>{badgeLabel}</span>
            </span>
          )}

          {onOpenGallery && (
            <button
              type="button"
              onClick={() => onOpenGallery({ title, photos: safePhotos })}
              className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-xl bg-slate-950/75 hover:bg-slate-950 text-white px-2.5 py-1 text-[10px] font-bold backdrop-blur-xs transition-colors cursor-pointer"
            >
              <Images className="w-3 h-3 text-teal-300" />
              <span>Galeri ({safePhotos.length})</span>
            </button>
          )}
        </div>

        {/* Konten Informasi Kos */}
        <div className={compact ? 'p-4 space-y-2' : 'p-4 space-y-2.5'}>
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <h3
              className={`font-extrabold text-slate-900 leading-snug ${
                compact ? 'text-sm truncate w-full' : 'text-base'
              }`}
            >
              {title}
            </h3>

            {isAvailable ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                <CheckCircle2 className="w-3 h-3" />
                {compact
                  ? `Tersedia ${Number(availableRooms)}`
                  : `Tersedia ${Number(availableRooms)} Kamar`}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full">
                <XCircle className="w-3 h-3" />
                Penuh
              </span>
            )}
          </div>

          {variant === 'recommendation' && subtitle && (
            <p className="text-xs text-slate-600 leading-relaxed">{subtitle}</p>
          )}

          {variant === 'recommendation' && highlight && (
            <p className="text-[11px] font-semibold text-slate-700 bg-slate-50 border border-slate-100 rounded-xl px-2.5 py-1.5">
              {highlight}
            </p>
          )}

          {location && (
            <p className="text-[11px] text-slate-500 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              <span className="truncate">{location}</span>
            </p>
          )}

          {Number.isFinite(distanceKm) && (
            <p className="flex items-center gap-1 text-[11px] font-bold text-emerald-800">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              {distanceKm < 1
                ? `${Math.round(distanceKm * 1000)} m dari Anda`
                : `${distanceKm.toFixed(1)} km dari Anda`}
            </p>
          )}
        </div>
      </div>

      {/* Footer Harga & Tombol Aksi */}
      <div className="px-4 pb-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] text-slate-400 font-medium">{priceLabel}</p>
          <p className="text-xs sm:text-sm font-extrabold text-[#00a79d]">
            Rp {formatRupiah(price, fallbackPrice)}
            <span className="text-[11px] font-normal text-slate-500"> / bln</span>
          </p>
        </div>

        <Link
          href={ctaHref}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#007a72] hover:bg-[#005f59] text-white text-xs font-bold transition-colors shrink-0"
        >
          <LogIn className="w-3.5 h-3.5" />
          <span>{ctaLabel}</span>
        </Link>
      </div>
    </article>
  );
}