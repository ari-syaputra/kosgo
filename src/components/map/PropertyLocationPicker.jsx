'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { LocateFixed, LoaderCircle, MapPin, MapPinned, Search, X } from 'lucide-react';

const LeafletMap = dynamic(() => import('@/components/map/LeafletMap'), {
  ssr: false,
  loading: () => <div className="h-full animate-pulse bg-slate-100" />,
});

export default function PropertyLocationPicker({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const chooseLocation = (location) => {
    const fullAddress = location.displayName || location.address;
    onChange({
      address: fullAddress.slice(0, 191),
      city: location.city,
      latitude: location.latitude,
      longitude: location.longitude,
      mapsLink: `https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`,
    });
    setResults([]);
    setQuery(fullAddress);
    setError('');
    setNotice('');
  };

  const searchPlaces = async () => {
    if (!query.trim()) return;
    setIsSearching(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/geocoding?q=${encodeURIComponent(query.trim())}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Lokasi gagal dicari.');
      setResults(result.locations || []);
      if (!result.locations?.length) setError('Lokasi tidak ditemukan. Klik titik yang tepat pada peta.');
    } catch (searchError) {
      setError(searchError.message || 'Lokasi gagal dicari.');
    } finally {
      setIsSearching(false);
    }
  };

  const reverseGeocode = async ({ lat, lon }) => {
    setIsResolving(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/geocoding?lat=${lat}&lon=${lon}`);
      const result = await response.json();
      if (!response.ok || !result.location) {
        throw new Error(result.error || 'Alamat titik ini belum tersedia.');
      }
      chooseLocation(result.location);
    } catch {
      const coordinates = `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
      chooseLocation({
        address: `Titik lokasi ${coordinates}`,
        city: value.city || '',
        latitude: lat,
        longitude: lon,
        displayName: `Titik peta ${coordinates}`,
      });
      setNotice('Titik peta tersimpan. Lengkapi kota secara manual jika belum terisi.');
    } finally {
      setIsResolving(false);
    }
  };

  const hasCoordinates =
    value.latitude !== null && value.latitude !== undefined && value.latitude !== '' &&
    value.longitude !== null && value.longitude !== undefined && value.longitude !== '' &&
    Number.isFinite(Number(value.latitude)) && Number.isFinite(Number(value.longitude));

  const requestCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError('Browser ini tidak mendukung akses lokasi. Cari alamat atau pilih titik pada peta.');
      return;
    }

    setIsLocating(true);
    setError('');
    setNotice('Meminta izin lokasi perangkat...');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setNotice('Lokasi ditemukan. Sedang membaca alamat lengkap...');
        reverseGeocode({ lat: coords.latitude, lon: coords.longitude })
          .finally(() => setIsLocating(false));
      },
      (locationError) => {
        setIsLocating(false);
        setNotice('');
        setError(locationError.code === 1
          ? 'Izin lokasi tidak diberikan. Anda tetap bisa mencari alamat atau memilih titik pada peta.'
          : 'Lokasi perangkat tidak tersedia. Coba lagi atau pilih titik pada peta.');
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  };

  const openPicker = () => {
    setIsOpen(true);
    setError('');
    setNotice('');
    if (!hasCoordinates) requestCurrentLocation();
  };

  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <label htmlFor="property-address" className="mb-1.5 block text-sm font-semibold text-slate-700">Alamat lengkap</label>
          <textarea
            id="property-address"
            name="address"
            value={value.address || ''}
            onChange={(event) => onChange({ ...value, address: event.target.value })}
            required
            maxLength={191}
            rows={2}
            placeholder="Pilih titik pada peta atau isi alamat"
            className="w-full resize-y rounded-lg border border-slate-300 px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
          />
        </div>
        <button
          type="button"
          onClick={openPicker}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900 transition hover:bg-emerald-100"
        >
          <MapPin className="h-4 w-4" />
          Pilih titik peta
        </button>
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-100 flex items-center justify-center bg-slate-950/65 p-2 backdrop-blur-sm sm:p-5">
          <section role="dialog" aria-modal="true" aria-labelledby="location-picker-title" className="flex h-[min(92vh,780px)] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-white/70 bg-white shadow-2xl">
            <header className="flex items-center justify-between gap-4 border-b border-slate-200 px-4 py-3.5 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><MapPinned className="h-5 w-5" /></span>
                <div className="min-w-0">
                  <h2 id="location-picker-title" className="text-base font-bold text-slate-950">Tentukan lokasi kos</h2>
                  <p className="mt-0.5 text-xs text-slate-500">Gunakan lokasi perangkat, cari alamat, atau pilih titik pada peta.</p>
                </div>
              </div>
              <button type="button" onClick={() => setIsOpen(false)} aria-label="Tutup peta" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900">
                <X className="h-5 w-5" />
              </button>
            </header>

            <div role="search" className="flex gap-2 border-b border-slate-100 bg-white p-3 sm:px-6 sm:py-4">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    searchPlaces();
                  }
                }}
                placeholder="Cari nama jalan, kawasan, atau kota..."
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
              <button type="button" onClick={searchPlaces} disabled={isSearching} aria-label="Cari lokasi" className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3.5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60">
                <Search className="h-4 w-4" />
                <span className="hidden sm:inline">{isSearching ? 'Mencari...' : 'Cari'}</span>
              </button>
            </div>

            {results.length > 0 && (
              <ul className="max-h-36 divide-y divide-slate-100 overflow-y-auto border-b border-slate-200 bg-white">
                {results.map((location, index) => (
                  <li key={`${location.latitude}-${location.longitude}-${index}`}>
                    <button type="button" onClick={() => chooseLocation(location)} className="w-full px-4 py-2.5 text-left text-sm text-slate-700 transition hover:bg-emerald-50 sm:px-6">
                      <span className="block font-semibold text-slate-900">{location.address}</span>
                      <span className="mt-0.5 block truncate text-slate-500">{location.displayName}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="relative min-h-64 flex-1 bg-slate-100 sm:min-h-80">
              <LeafletMap
                latitude={value.latitude}
                longitude={value.longitude}
                onSelect={reverseGeocode}
              />
              <button
                type="button"
                onClick={requestCurrentLocation}
                disabled={isLocating || isResolving}
                className="absolute right-3 top-3 z-1000 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 shadow-md transition hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-70 sm:right-4 sm:top-4"
              >
                {isLocating ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4 text-emerald-700" />}
                <span>{isLocating ? 'Mencari lokasi...' : 'Lokasi saya'}</span>
              </button>
              {isResolving && (
                <p role="status" className="absolute left-1/2 top-3 z-500 -translate-x-1/2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-lg">
                  Membaca alamat titik...
                </p>
              )}
            </div>

            <footer className="flex flex-col gap-3 border-t border-slate-200 bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="min-w-0">
                {error ? <p role="alert" className="text-xs font-medium text-rose-700">{error}</p> : notice ? <p role="status" className="text-xs font-medium text-emerald-700">{notice}</p> : (
                  <p className="truncate text-xs text-slate-600">
                    {value.address ? `${value.address}${value.city ? `, ${value.city}` : ''}` : 'Belum ada titik dipilih'}
                  </p>
                )}
                {hasCoordinates && (
                  <p className="mt-0.5 text-[11px] text-slate-400">{Number(value.latitude).toFixed(5)}, {Number(value.longitude).toFixed(5)}</p>
                )}
              </div>
              <button type="button" onClick={() => setIsOpen(false)} disabled={!hasCoordinates} className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">
                Gunakan lokasi ini
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}