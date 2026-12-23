'use client';

import { MapPin, Navigation, PhoneCall, CheckCircle2 } from 'lucide-react';

function formatWaNumber(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return `62${digits}`;
}

export default function LokasiPemilikCard({ kost, senderName }) {
  if (!kost) return null;

  const kostTitle = kost.title || kost.name || 'Kos';
  const kostLocation = kost.location || kost.address || 'Lokasi kos';

  const rawLat = kost.latitude ?? kost.lat;
  const rawLng = kost.longitude ?? kost.lng;
  const latNum = typeof rawLat === 'number' ? rawLat : Number(rawLat);
  const lngNum = typeof rawLng === 'number' ? rawLng : Number(rawLng);

  const hasCoords =
    rawLat !== null &&
    rawLat !== undefined &&
    rawLng !== null &&
    rawLng !== undefined &&
    Number.isFinite(latNum) &&
    Number.isFinite(lngNum);

  const mapQuery = hasCoords
    ? `${latNum},${lngNum}`
    : encodeURIComponent(`${kostTitle}, ${kostLocation}`);

  const mapEmbedUrl = hasCoords
    ? `https://maps.google.com/maps?q=${latNum},${lngNum}&z=16&output=embed`
    : `https://maps.google.com/maps?q=${mapQuery}&z=15&output=embed`;

  const externalMapsUrl = hasCoords
    ? `https://www.google.com/maps/search/?api=1&query=${latNum},${lngNum}`
    : `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

  const ownerWaRaw =
    kost.whatsapp ||
    kost.ownerPhone ||
    kost.ownerWhatsapp ||
    kost.phone ||
    '';
  const ownerWaDigits = formatWaNumber(ownerWaRaw);
  const ownerName = kost.ownerName || 'Pemilik Kos';

  const officialBotNumber = String(process.env.NEXT_PUBLIC_KOSGO_WHATSAPP_NUMBER || '').replace(/\D/g, '');
  const waTarget = officialBotNumber || ownerWaDigits;
  const waMessage = encodeURIComponent(
    `Halo ${ownerName}, saya ${senderName || 'calon penyewa'} ingin menanyakan informasi dan ketersediaan kamar di *${kostTitle}* (${kostLocation}). [ID:${kost.id}]`
  );
  const trackContact = () => {
    if (!kost.id) return;
    fetch(`/api/properties/${encodeURIComponent(kost.id)}/interactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'CONTACT_OWNER' }),
      keepalive: true,
    }).catch(() => {});
  };

  return (
    <div className="h-full flex flex-col gap-5">
      <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Titik Lokasi Kos
            </h2>
          </div>
          <a
            href={externalMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#00a79d] hover:underline"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>Buka Google Maps</span>
          </a>
        </div>

        <div className="relative w-full h-56 bg-slate-200">
          <iframe
            title={`Peta lokasi ${kostTitle}`}
            src={mapEmbedUrl}
            className="w-full h-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>

        <div className="p-4 space-y-1">
          <p className="text-sm font-bold text-slate-900">{kostTitle}</p>
          <p className="text-xs text-slate-500 leading-relaxed">{kostLocation}</p>
          {hasCoords && (
            <p className="text-[11px] text-slate-400 font-mono pt-0.5">
              {latNum.toFixed(5)}, {lngNum.toFixed(5)}
            </p>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-between bg-white rounded-3xl border border-emerald-200 p-5 shadow-sm gap-4">
        <div className="p-4 rounded-2xl bg-emerald-50/80 space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>WhatsApp Pemilik Kos ({ownerName})</span>
          </span>
          <p className="text-lg font-black text-slate-900 tracking-tight">
            {ownerWaRaw || 'Nomor belum tersedia'}
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">
            Hubungi pemilik kos langsung untuk tanya ketersediaan kamar atau aturan kos.
          </p>
        </div>

        {ownerWaDigits ? (
          <a
            href={`https://wa.me/${waTarget}?text=${waMessage}`}
            onClick={trackContact}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold transition-colors shadow-xs"
          >
            <PhoneCall className="w-4 h-4" />
            <span>Chat WA Pemilik Kos</span>
          </a>
        ) : (
          <button
            type="button"
            disabled
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl bg-slate-200 text-slate-500 text-xs sm:text-sm font-bold cursor-not-allowed"
          >
            <PhoneCall className="w-4 h-4" />
            <span>WhatsApp Belum Tersedia</span>
          </button>
        )}
      </div>
    </div>
  );
}