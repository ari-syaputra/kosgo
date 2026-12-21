'use client';

import { useState } from 'react';
import {
  Heart,
  MapPin,
  Eye,
  Wifi,
  Tv,
  Bed,
  Wind,
  Home,
  Users,
  Building2,
  Navigation,
} from 'lucide-react';

export default function KostCard({ item, onSelect }) {
  const [imgError, setImgError] = useState(false);
  const hasValidImage = Boolean(item.image) && !imgError;

  return (
    <div
      onClick={() => onSelect?.(item)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect?.(item);
        }
      }}
      className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-xl transition-shadow duration-200 flex flex-col group cursor-pointer w-full"
    >
      {/* Gambar Kost */}
      <div className="relative h-48 w-full bg-slate-100 overflow-hidden">
        {hasValidImage ? (
          <img
            src={item.image}
            alt={item.title}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-linear-to-br from-emerald-50 to-teal-100/70 text-emerald-700/70">
            <Building2 className="h-10 w-10 mb-1.5" />
            <span className="text-[11px] font-semibold">Belum ada foto</span>
          </div>
        )}

        {/* Badge Sisa Kamar */}
        <div className="absolute bottom-3 left-3 bg-slate-900/80 backdrop-blur-md text-white text-xs font-semibold px-3 py-1 rounded-full">
          {item.remaining}
        </div>

        {/* Tombol Favorit */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
          }}
          aria-label={`Simpan ${item.title} ke favorit`}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/80 backdrop-blur-md flex items-center justify-center text-slate-600 hover:text-red-500 hover:bg-white transition-colors cursor-pointer"
        >
          <Heart className="w-4 h-4" />
        </button>
      </div>

      {/* Detail Konten */}
      <div className="p-4 flex flex-col flex-1 justify-between space-y-3">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5">
            <span className="bg-emerald-50 text-emerald-600 font-semibold px-2.5 py-0.5 rounded-md inline-flex items-center gap-1">
              <Home className="w-3.5 h-3.5" />
              <span>{item.type}</span>
            </span>
            <span className="bg-emerald-50 text-emerald-600 font-semibold px-2.5 py-0.5 rounded-md inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              <span>{item.gender}</span>
            </span>
          </div>
          <div className="flex items-center gap-1 text-slate-400 font-medium">
            <Eye className="w-3.5 h-3.5" />
            <span>{item.views}</span>
          </div>
        </div>

        <h3 className="font-bold text-slate-900 text-base line-clamp-1 group-hover:text-emerald-600 transition-colors">
          {item.title}
        </h3>

        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
          <span className="truncate">{item.location}</span>
        </div>

        {Number.isFinite(item.distanceKm) && (
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
            <Navigation className="h-3.5 w-3.5 shrink-0" />
            <span>
              {item.distanceKm < 1
                ? `${Math.round(item.distanceKm * 1000)} m dari Anda`
                : `${item.distanceKm.toFixed(1)} km dari Anda`}
            </span>
          </div>
        )}

        <div className="flex items-center gap-2 pt-1">
          <div className="p-1.5 rounded-md bg-slate-100 text-slate-600" title="WiFi">
            <Wifi className="w-3.5 h-3.5" />
          </div>
          <div className="p-1.5 rounded-md bg-slate-100 text-slate-600" title="AC">
            <Wind className="w-3.5 h-3.5" />
          </div>
          <div className="p-1.5 rounded-md bg-slate-100 text-slate-600" title="Kasur">
            <Bed className="w-3.5 h-3.5" />
          </div>
          <div className="p-1.5 rounded-md bg-slate-100 text-slate-600" title="TV">
            <Tv className="w-3.5 h-3.5" />
          </div>
          <div className="p-1.5 rounded-md bg-slate-100 text-slate-600 text-xs font-bold px-2">
            +2
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-baseline gap-1">
          <span className="text-xs text-slate-500 font-semibold">Rp</span>
          <span className="text-lg font-black text-slate-900">{item.price}</span>
          <span className="text-xs text-slate-400 font-medium">/ bulan</span>
        </div>
      </div>
    </div>
  );
}