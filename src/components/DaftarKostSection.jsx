'use client';

import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import KostCard from './KostCard';
import {
  readUserLocation,
  sortByDistance,
  USER_LOCATION_EVENT,
} from '@/lib/user-location';
import {
  SearchX,
  RotateCcw,
  Calendar,
  MapPin,
  Home,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

const OWNER_ROLES = ['PEMILIK', 'ADMIN_KOS'];
const INITIAL_VISIBLE_COUNT = 8;

function mapPropertyToCardItem(property) {
  const numericPrice = Number(property.price || 0);
  const availableCount = Number(property.availableRooms ?? 0);
  const rawType = String(property.type || 'CAMPUR').toUpperCase();

  const genderMap = {
    PUTRA: 'Putra',
    PUTRI: 'Putri',
    CAMPUR: 'Campur',
    APARTEMEN: 'Campur',
  };

  const firstImage =
    Array.isArray(property.images) && property.images.length > 0
      ? property.images[0]?.url
      : property.image || null;

  return {
    id: property.id,
    title: property.title || 'Properti Kos',
    location: [property.address, property.city].filter(Boolean).join(', ') || '-',
    city: property.city || '',
    address: property.address || '',
    price: numericPrice,
    priceFormatted: numericPrice.toLocaleString('id-ID'),
    remaining: availableCount > 0 ? `Sisa ${availableCount} kamar` : 'Kamar penuh',
    availableRooms: availableCount,
    type: rawType === 'APARTEMEN' ? 'Apartemen' : 'Kost',
    gender: genderMap[rawType] || 'Campur',
    category: rawType.toLowerCase(),
    views: Number(property.views ?? 0),
    image: firstImage,
    latitude: property.latitude == null ? null : Number(property.latitude),
    longitude: property.longitude == null ? null : Number(property.longitude),
  };
}

export default function DaftarKostSection({
  initialProperties = null,
}) {
  const { data: session, status } = useSession();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const queryLocation = searchParams.get('q') || '';
  const queryDate = searchParams.get('date') || '';
  const queryType = searchParams.get('type') || '';

  const isSearching = Boolean(queryLocation || queryDate || queryType);
  const [showAll, setShowAll] = useState(false);
  const [fetchedProperties, setFetchedProperties] = useState([]);
  const [isLoadingFetch, setIsLoadingFetch] = useState(initialProperties === null);
  const [userLocation, setUserLocation] = useState(null);

  useEffect(() => {
    if (initialProperties !== null) return;

    let active = true;
    async function loadProperties() {
      try {
        const res = await fetch('/api/properties', { cache: 'no-store' });
        const json = await res.json();
        if (active && res.ok && Array.isArray(json.data)) {
          setFetchedProperties(json.data);
        }
      } catch (err) {
        console.error('Gagal memuat daftar properti:', err);
      } finally {
        if (active) setIsLoadingFetch(false);
      }
    }

    loadProperties();
    return () => {
      active = false;
    };
  }, [initialProperties]);

  const rawList = initialProperties !== null ? initialProperties : fetchedProperties;

  const kostList = useMemo(
    () => (Array.isArray(rawList) ? rawList.map(mapPropertyToCardItem) : []),
    [rawList]
  );

  const isAuthenticated = status === 'authenticated';
  const userRole = session?.user?.role;
  const isOwnerOrAdmin = OWNER_ROLES.includes(userRole);

  const filteredKost = useMemo(() => {
    const filtered = isSearching
      ? kostList.filter((item) => {
        const matchLocation = queryLocation
          ? item.location.toLowerCase().includes(queryLocation.toLowerCase()) ||
            item.title.toLowerCase().includes(queryLocation.toLowerCase())
          : true;

        const matchType = queryType
          ? item.category.toLowerCase() === queryType.toLowerCase() ||
            item.type.toLowerCase() === queryType.toLowerCase()
          : true;

        return matchLocation && matchType;
      })
      : kostList;

    if (!userLocation) return filtered;

    return sortByDistance(filtered, userLocation);
  }, [isSearching, kostList, queryLocation, queryType, userLocation]);

  const visibleKost = showAll
    ? filteredKost
    : filteredKost.slice(0, INITIAL_VISIBLE_COUNT);
  const hasMoreKost = filteredKost.length > INITIAL_VISIBLE_COUNT;

  const handleResetFilter = () => {
    setShowAll(false);
    router.push(pathname || '/dashboard/pengguna', { scroll: false });
  };

  useEffect(() => {
    const savedLocation = readUserLocation();
    const restoreTimer = savedLocation
      ? window.setTimeout(() => setUserLocation(savedLocation), 0)
      : null;
    const handleLocationChange = (event) => {
      setUserLocation(event.detail);
      setShowAll(false);
    };

    window.addEventListener(USER_LOCATION_EVENT, handleLocationChange);
    return () => {
      if (restoreTimer) window.clearTimeout(restoreTimer);
      window.removeEventListener(USER_LOCATION_EVENT, handleLocationChange);
    };
  }, []);

  const handleCardClick = (item) => {
    const query = queryDate ? `?date=${encodeURIComponent(queryDate)}` : '';
    const detailUrl = `/dashboard/pengguna/${item.id}${query}`;

    if (!isAuthenticated) {
      router.push(`/login?callbackUrl=${encodeURIComponent(detailUrl)}`);
      return;
    }

    if (isOwnerOrAdmin) {
      router.push('/dashboard/pemilik');
      return;
    }

    router.push(detailUrl);
  };

  return (
    <section id="hasil-pencarian-kos" className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        {isSearching ? (
          <div className="mb-10 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-6">
              <div>
                <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Hasil Pencarian Hunian ({filteredKost.length} ditemukan)
                </h2>
                <p className="text-slate-500 text-sm mt-1">
                  Klik kartu kos untuk melihat detail lengkap, nomor WA pemilik, dan form pemesanan kamar
                </p>
              </div>

              <button
                type="button"
                onClick={handleResetFilter}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors self-start md:self-auto cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Pencarian
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400 font-medium mr-1">Filter aktif:</span>
              {queryLocation && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-teal-50 text-[#00a79d] font-semibold border border-teal-100">
                  <MapPin className="w-3.5 h-3.5" />
                  Lokasi: {'"'}
                  {queryLocation}
                  {'"'}
                </span>
              )}
              {queryType && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-teal-50 text-[#00a79d] font-semibold border border-teal-100 capitalize">
                  <Home className="w-3.5 h-3.5" />
                  Tipe: {queryType}
                </span>
              )}
              {queryDate && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-teal-50 text-[#00a79d] font-semibold border border-teal-100">
                  <Calendar className="w-3.5 h-3.5" />
                  Masuk: {queryDate}
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center space-y-3 mb-12">
            <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
              Rekomendasi Kost Untukmu
            </h2>
            <div className="w-16 h-1.5 bg-emerald-500 mx-auto rounded-full" />
            <p className="text-slate-500 text-sm md:text-base font-normal pt-2">
              Klik salah satu kartu kos untuk melihat detail lengkap, kontak WA pemilik, dan form pemesanan kamar
            </p>
          </div>
        )}

        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-h-5">
            {userLocation ? (
              <p className="text-xs font-medium text-emerald-800">
                Hasil diurutkan dari kos terdekat. Lokasi Anda hanya digunakan di perangkat ini.
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                Perbarui lokasi dari navbar untuk mengurutkan rekomendasi berdasarkan jarak.
              </p>
            )}
          </div>
        </div>

        {isLoadingFetch ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-80 rounded-3xl border border-slate-200/80 bg-slate-100/70 animate-pulse"
              />
            ))}
          </div>
        ) : visibleKost.length > 0 ? (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
              {visibleKost.map((item) => (
                <KostCard
                  key={item.id}
                  item={{ ...item, price: item.priceFormatted || item.price }}
                  onSelect={handleCardClick}
                />
              ))}
            </div>

            {hasMoreKost && (
              <div className="mt-10 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAll((prev) => !prev)}
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-full border-2 border-emerald-500 text-emerald-600 hover:bg-emerald-500 hover:text-white font-bold text-sm transition-colors cursor-pointer shadow-xs"
                >
                  {showAll ? (
                    <>
                      <span>Tampilkan Lebih Sedikit</span>
                      <ChevronUp className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      <span>Lihat Semua ({filteredKost.length} Kos)</span>
                      <ChevronDown className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-16 px-4 bg-slate-50 rounded-3xl border border-slate-100">
            <div className="w-16 h-16 bg-slate-200/70 text-slate-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <SearchX className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">
              {isSearching ? 'Hunian tidak ditemukan' : 'Belum ada data kos tersedia'}
            </h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mt-1 mb-6">
              {isSearching
                ? 'Maaf, belum ada kos yang sesuai dengan filter pencarian Anda.'
                : 'Properti kos yang didaftarkan pengelola akan otomatis muncul di sini.'}
            </p>
            {isSearching && (
              <button
                type="button"
                onClick={handleResetFilter}
                className="px-6 py-2.5 bg-[#00a79d] hover:bg-[#008f86] text-white text-sm font-semibold rounded-full transition-colors cursor-pointer"
              >
                Reset dan Lihat Semua Rekomendasi
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}