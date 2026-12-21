'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  readUserLocation,
  requestAndSaveUserLocation,
  sortByDistance,
  USER_LOCATION_EVENT,
} from '@/lib/user-location';
import HeroSection from '@/components/landing/HeroSection';
// import RekomendasiKostSection from '@/components/DaftarKostSection';
import UnitSelectionSection from '@/components/landing/UnitSelectionSection';
import FacilitiesSection from '@/components/landing/FacilitiesSection';
import LocationAccessSection from '@/components/landing/LocationAccessSection';
import RulesSystemSection from '@/components/landing/RulesSystemSection';
import BookingFlowContact from '@/components/landing/BookingFlowContact';
import PopularLinks from '@/components/landing/PopularLinks';
import LandingFooter from '@/components/landing/LandingFooter';

function HomeLoadingSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat beranda" className="min-h-screen animate-pulse bg-white">
      <section className="relative flex min-h-145 items-center justify-center overflow-hidden rounded-b-4xl bg-emerald-950 px-4 py-24 sm:min-h-155 sm:rounded-b-[3rem]">
        <div className="w-full max-w-6xl space-y-8">
          <div className="mx-auto max-w-3xl space-y-4 text-center">
            <div className="mx-auto h-3 w-44 rounded-full bg-emerald-700" />
            <div className="mx-auto h-10 w-3/4 max-w-xl rounded-lg bg-emerald-700 sm:h-12" />
            <div className="mx-auto h-4 w-5/6 max-w-2xl rounded-full bg-emerald-800" />
          </div>
          <div className="mx-auto grid max-w-5xl gap-3 rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm sm:grid-cols-[1.4fr_1fr_auto] sm:p-5">
            <div className="h-12 rounded-xl bg-white/20" />
            <div className="h-12 rounded-xl bg-white/20" />
            <div className="h-12 rounded-xl bg-emerald-700 sm:w-32" />
          </div>
          <div className="flex justify-center gap-2">
            <div className="h-2.5 w-8 rounded-full bg-white/70" />
            <div className="h-2.5 w-2.5 rounded-full bg-white/30" />
            <div className="h-2.5 w-2.5 rounded-full bg-white/30" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl space-y-8 px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl space-y-3 text-center">
          <div className="mx-auto h-3 w-40 rounded-full bg-emerald-100" />
          <div className="mx-auto h-8 w-4/5 rounded-lg bg-slate-200" />
          <div className="mx-auto h-4 w-2/3 rounded-full bg-slate-100" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
              <div key={`category-${index}`} className="overflow-hidden rounded-2xl border border-slate-100 bg-white">
              <div className="aspect-16/10 bg-slate-100" />
              <div className="space-y-3 p-4">
                <div className="h-4 w-2/3 rounded-full bg-slate-200" />
                <div className="h-3 w-full rounded-full bg-slate-100" />
                <div className="h-3 w-4/5 rounded-full bg-slate-100" />
                <div className="flex justify-between pt-2">
                  <div className="h-4 w-24 rounded-full bg-emerald-100" />
                  <div className="h-8 w-20 rounded-lg bg-emerald-100" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-slate-50 py-14">
        <div className="mx-auto max-w-7xl space-y-7 px-4 sm:px-6 lg:px-8">
          <div className="space-y-3">
            <div className="h-7 w-72 max-w-full rounded-lg bg-slate-200" />
            <div className="h-4 w-96 max-w-full rounded-full bg-slate-100" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, index) => (
              <div key={`property-${index}`} className="overflow-hidden rounded-2xl border border-slate-100 bg-white">
                <div className="aspect-4/3 bg-slate-100" />
                <div className="space-y-3 p-4">
                  <div className="h-3 w-1/3 rounded-full bg-emerald-100" />
                  <div className="h-4 w-4/5 rounded-full bg-slate-200" />
                  <div className="h-3 w-full rounded-full bg-slate-100" />
                  <div className="h-4 w-2/3 rounded-full bg-slate-200" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-5 px-4 py-14 sm:px-6 md:grid-cols-2 lg:px-8">
        <div className="h-64 rounded-2xl bg-slate-100" />
        <div className="h-64 rounded-2xl bg-slate-100" />
      </section>
      <div className="h-48 bg-emerald-950" />
    </div>
  );
}

function HomeContent() {
  const searchParams = useSearchParams();
  const [checkingSession, setCheckingSession] = useState(true);
  const [properties, setProperties] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const locationRequested = useRef(false);

  const queryText = (searchParams.get('q') || '').trim().toLowerCase();
  const queryType = (searchParams.get('type') || '').trim().toUpperCase();
  const queryDate = searchParams.get('date') || '';
  const rawMinPrice = searchParams.get('minPrice');
  const rawMaxPrice = searchParams.get('maxPrice');
  const minPrice =
    rawMinPrice !== null &&
    rawMinPrice !== '' &&
    Number.isFinite(Number(rawMinPrice)) &&
    Number(rawMinPrice) >= 0
      ? Number(rawMinPrice)
      : null;
  const maxPrice =
    rawMaxPrice !== null &&
    rawMaxPrice !== '' &&
    Number.isFinite(Number(rawMaxPrice)) &&
    Number(rawMaxPrice) >= 0
      ? Number(rawMaxPrice)
      : null;
  const availableOnly = searchParams.get('availableOnly') === 'true';

  const isSearching = Boolean(
    queryText || queryType || queryDate || minPrice !== null || maxPrice !== null || availableOnly
  );

  useEffect(() => {
    let active = true;

    async function initPage() {
      try {
        const propRes = await fetch('/api/properties', { cache: 'no-store' });
        const propData = propRes.ok ? await propRes.json() : {};
        const list = Array.isArray(propData)
          ? propData
          : propData.properties || propData.data || [];

        if (active) {
          setProperties(list);
        }
      } catch (err) {
        console.error('Gagal memuat data landing page:', err);
      } finally {
        if (active) {
          setCheckingSession(false);
        }
      }
    }

    initPage();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleLocationChange = (event) => {
      setUserLocation(event.detail);
    };

    window.addEventListener(USER_LOCATION_EVENT, handleLocationChange);
    return () => window.removeEventListener(USER_LOCATION_EVENT, handleLocationChange);
  }, []);

  const requestUserLocation = useCallback(() => {
    requestAndSaveUserLocation().catch(() => {});
  }, []);

  useEffect(() => {
    if (locationRequested.current) return;
    locationRequested.current = true;

    const savedLocation = readUserLocation();
    if (savedLocation) {
      const restoreTimer = window.setTimeout(() => {
        setUserLocation(savedLocation);
      }, 0);
      return () => window.clearTimeout(restoreTimer);
    }
    const requestTimer = window.setTimeout(requestUserLocation, 0);
    return () => window.clearTimeout(requestTimer);
  }, [requestUserLocation]);

  const filteredProperties = useMemo(() => {
    const filtered = properties.filter((item) => {
      if (queryType && queryType !== 'ALL' && item.type !== queryType) {
        return false;
      }
      const price = Number(item.price || 0);
      if (minPrice !== null && price < minPrice) return false;
      if (maxPrice !== null && price > maxPrice) return false;
      if (availableOnly && Number(item.availableRooms || 0) <= 0) return false;
      if (queryText) {
        const hay = `${item.title || ''} ${item.city || ''} ${item.address || ''} ${item.type || ''}`.toLowerCase();
        if (!hay.includes(queryText)) return false;
      }
      return true;
    });

    return sortByDistance(filtered, userLocation);
  }, [availableOnly, maxPrice, minPrice, properties, queryText, queryType, userLocation]);

  if (checkingSession) {
    return <HomeLoadingSkeleton />;
  }

  const primaryPhone =
    properties.find((p) => p.owner?.phone)?.owner?.phone || '6281234567890';

  return (
    <div className="flex flex-col min-h-screen bg-white text-slate-800">
      <HeroSection />

      {/* <RekomendasiKostSection /> */}

      <UnitSelectionSection
        properties={filteredProperties}
        entryDate={queryDate}
        isFilteredSearch={isSearching}
        userLocation={userLocation}
      />

      {/* Jika sedang mencari, bagian informasi tambahan disembunyikan */}
      {!isSearching && (
        <>
          <FacilitiesSection />
          <LocationAccessSection />
          <RulesSystemSection />
          <BookingFlowContact whatsappNumber={primaryPhone} />
          <PopularLinks />
        </>
      )}

      <LandingFooter />
    </div>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={<HomeLoadingSkeleton />}
    >
      <HomeContent />
    </Suspense>
  );
}