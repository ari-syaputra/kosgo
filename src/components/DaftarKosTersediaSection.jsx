'use client';

import { useState, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import KostInfoCard from '@/components/KostInfoCard';

const FALLBACK_IMAGE = '/images/kos1.png';

const TABS = [
  { key: 'ALL', label: 'Semua' },
  { key: 'PUTRA', label: 'Putra' },
  { key: 'PUTRI', label: 'Putri' },
  { key: 'CAMPUR', label: 'Campur' },
];

export default function DaftarKosTersediaSection({
  properties = [],
  entryDate = '',
  onOpenGallery,
}) {
  const [activeTab, setActiveTab] = useState('ALL');
  const { data: session, status } = useSession();
  const isOwner = ['PEMILIK', 'ADMIN_KOS'].includes(session?.user?.role);

  const filteredProperties = useMemo(() => {
    if (activeTab === 'ALL') return properties;
    return properties.filter((p) => p.type === activeTab);
  }, [properties, activeTab]);

  if (!Array.isArray(properties) || properties.length === 0) {
    return null;
  }

  return (
    <div className="space-y-5 pt-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
            Daftar Properti Kos Tersedia
          </h3>
          <p className="text-xs text-slate-500">
            Klik tombol galeri untuk melihat foto kamar, atau masuk untuk melakukan pemesanan.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                activeTab === tab.key
                  ? 'bg-[#00a79d] text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {filteredProperties.map((item) => {
          const rawPhotos =
            Array.isArray(item.images) && item.images.length > 0
              ? item.images.map((img) => img?.url).filter(Boolean)
              : [];
          const photos = rawPhotos.length > 0 ? rawPhotos : [FALLBACK_IMAGE];
          const dateQuery = entryDate ? `?date=${encodeURIComponent(entryDate)}` : '';
          const detailPath = `/dashboard/pengguna/${item.id}${dateQuery}`;
          const ctaHref =
            status === 'authenticated'
              ? isOwner
                ? '/dashboard/pemilik'
                : detailPath
              : `/login?callbackUrl=${encodeURIComponent(detailPath)}`;

          return (
            <KostInfoCard
              key={item.id}
              variant="listing"
              compact
              badgeLabel={item.type}
              badgeClass="bg-white/95 text-slate-800 border-slate-200 shadow-2xs"
              title={item.title}
              location={`${item.address}, ${item.city}`}
              price={item.price}
              availableRooms={item.availableRooms}
              photos={photos}
              distanceKm={item.distanceKm}
              ctaHref={ctaHref}
              ctaLabel={isOwner ? 'Kelola' : 'Pesan'}
              onOpenGallery={onOpenGallery}
            />
          );
        })}
      </div>
    </div>
  );
}