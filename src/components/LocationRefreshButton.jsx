'use client';

import { useEffect, useState } from 'react';
import { LocateFixed, LoaderCircle } from 'lucide-react';
import {
  readUserLocation,
  requestAndSaveUserLocation,
  USER_LOCATION_EVENT,
} from '@/lib/user-location';

export default function LocationRefreshButton({ compact = false }) {
  const [isRequesting, setIsRequesting] = useState(false);
  const [hasLocation, setHasLocation] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => setHasLocation(Boolean(readUserLocation())), 0);
    const handleLocationChange = (event) => {
      setHasLocation(Boolean(event.detail));
      setMessage('Lokasi diperbarui');
    };

    window.addEventListener(USER_LOCATION_EVENT, handleLocationChange);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(USER_LOCATION_EVENT, handleLocationChange);
    };
  }, []);

  const updateLocation = async () => {
    setMessage('');
    setIsRequesting(true);
    try {
      await requestAndSaveUserLocation();
    } catch (error) {
      setMessage(error.message || 'Lokasi gagal diperbarui.');
    } finally {
      setIsRequesting(false);
    }
  };

  return (
    <div className="relative inline-flex">
      <button
        type="button"
        onClick={updateLocation}
        disabled={isRequesting}
        title={message || (hasLocation ? 'Perbarui lokasi' : 'Gunakan lokasi saya')}
        aria-label="Perbarui lokasi untuk rekomendasi kos terdekat"
        className={`inline-flex items-center justify-center gap-1.5 rounded-full border border-emerald-200 bg-white/95 px-3 py-2 text-xs font-bold text-emerald-800 shadow-sm transition hover:bg-emerald-50 disabled:cursor-wait disabled:opacity-60 ${compact ? 'h-10 w-10 px-0 sm:h-auto sm:w-auto sm:px-3' : ''}`}
      >
        {isRequesting ? (
          <LoaderCircle className="h-4 w-4 animate-spin" />
        ) : (
          <LocateFixed className="h-4 w-4" />
        )}
        <span className={compact ? 'hidden sm:inline' : ''}>
          {isRequesting ? 'Memperbarui...' : 'Perbarui lokasi'}
        </span>
      </button>
      {message && (
        <span role="status" className="sr-only">
          {message}
        </span>
      )}
    </div>
  );
}