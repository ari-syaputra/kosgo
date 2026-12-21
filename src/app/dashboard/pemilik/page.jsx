import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import {
  Plus,
  Building2,
  BedDouble,
  CheckCircle2,
  MapPin,
  Pencil,
  ClipboardList,
  Sparkles,
  UsersRound,
} from 'lucide-react';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import InteractionTrendChart from '@/components/pemilik/InteractionTrendChart';

const VALID_RANGES = new Set(['7', '30', '90', '365']);
const DAY_MS = 24 * 60 * 60 * 1000;

function getRangeStart(now, range) {
  if (range === '365') {
    return new Date(now.getFullYear(), now.getMonth() - 11, 1);
  }
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - Number(range) + 1);
  return start;
}

function createInteractionTrend(interactions, range, rangeStart) {
  const unit = range === '365' ? 'month' : range === '90' ? 'week' : 'day';
  const count = unit === 'month' ? 12 : unit === 'week' ? 13 : Number(range);
  const buckets = Array.from({ length: count }, (_, index) => {
    const date = new Date(rangeStart);
    if (unit === 'month') date.setMonth(date.getMonth() + index);
    else if (unit === 'week') date.setDate(date.getDate() + index * 7);
    else date.setDate(date.getDate() + index);

    const label = unit === 'month'
      ? date.toLocaleDateString('id-ID', { month: 'short' })
      : unit === 'week'
        ? date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
        : range === '7'
          ? date.toLocaleDateString('id-ID', { weekday: 'short' })
          : date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

    return { key: String(index), label, views: 0, contacts: 0, bookings: 0 };
  });

  for (const interaction of interactions) {
    const date = new Date(interaction.createdAt);
    let index;
    if (unit === 'month') {
      index = (date.getFullYear() - rangeStart.getFullYear()) * 12 + date.getMonth() - rangeStart.getMonth();
    } else {
      const difference = new Date(date.getFullYear(), date.getMonth(), date.getDate()) - rangeStart;
      index = Math.floor(difference / (unit === 'week' ? DAY_MS * 7 : DAY_MS));
    }
    if (index < 0 || index >= buckets.length) continue;

    if (interaction.type === 'VIEW') buckets[index].views += 1;
    if (interaction.type === 'CONTACT_OWNER') buckets[index].contacts += 1;
    if (interaction.type === 'BOOKING_SUBMITTED') buckets[index].bookings += 1;
  }

  return buckets;
}

export default async function PemilikDashboardPage({ searchParams }) {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');

  const isOwner =
    session.user.role === 'ADMIN_KOS' || session.user.role === 'PEMILIK';
  if (!isOwner) redirect('/dashboard/pengguna');

  const resolvedParams = await searchParams;
  const range = VALID_RANGES.has(String(resolvedParams?.range || '7'))
    ? String(resolvedParams?.range || '7')
    : '7';
  const now = new Date();
  const rangeStart = getRangeStart(now, range);
  const previousStart = new Date(rangeStart);
  if (range === '365') previousStart.setMonth(previousStart.getMonth() - 12);
  else previousStart.setDate(previousStart.getDate() - Number(range));

  const properties = await prisma.property.findMany({
    where: { ownerId: session.user.id },
    orderBy: { updatedAt: 'desc' },
    include: {
      images: { orderBy: { sortOrder: 'asc' }, take: 1 },
    },
  });

  // Hitung ringkasan statistik kos
  const totalProperties = properties.length;
  const totalAvailableRooms = properties.reduce(
    (sum, item) => sum + Number(item.availableRooms ?? 0),
    0
  );
  const approvedProperties = properties.filter(
    (item) => item.verificationStatus === 'APPROVED'
  ).length;
  const pendingProperties = properties.filter(
    (item) => item.verificationStatus === 'PENDING'
  ).length;

  const propertyIds = properties.map((property) => property.id);
  const upcomingDueDate = new Date(now);
  upcomingDueDate.setDate(upcomingDueDate.getDate() + 30);
  const [pendingBookingsCount, interactions, previousInteractionCount, duePaymentsCount] = await Promise.all([
    prisma.booking.count({ where: { property: { ownerId: session.user.id }, status: 'PENDING' } }),
    propertyIds.length
      ? prisma.propertyInteraction.findMany({
          where: { propertyId: { in: propertyIds }, createdAt: { gte: rangeStart, lte: now } },
          select: { type: true, createdAt: true },
        })
      : Promise.resolve([]),
    propertyIds.length
      ? prisma.propertyInteraction.count({
          where: { propertyId: { in: propertyIds }, createdAt: { gte: previousStart, lt: rangeStart } },
        })
      : Promise.resolve(0),
    prisma.rentPayment.count({
      where: {
        status: 'DUE',
        dueDate: { lte: upcomingDueDate },
        tenant: { ownerId: session.user.id, status: 'ACTIVE' },
      },
    }),
  ]);

  const interactionTrend = createInteractionTrend(interactions, range, rangeStart);
  const interactionTotals = interactions.reduce((totals, interaction) => {
    if (interaction.type === 'VIEW') totals.views += 1;
    if (interaction.type === 'CONTACT_OWNER') totals.contacts += 1;
    if (interaction.type === 'BOOKING_SUBMITTED') totals.bookings += 1;
    return totals;
  }, { views: 0, contacts: 0, bookings: 0 });
  interactionTotals.all = interactionTotals.views + interactionTotals.contacts + interactionTotals.bookings;
  const changePercent = previousInteractionCount
    ? Math.round(((interactionTotals.all - previousInteractionCount) / previousInteractionCount) * 100)
    : interactionTotals.all > 0 ? 100 : 0;

  const getStatusBadge = (status) => {
    if (status === 'APPROVED') {
      return 'bg-emerald-100 text-emerald-800 border border-emerald-200';
    }
    if (status === 'REJECTED') {
      return 'bg-rose-100 text-rose-800 border border-rose-200';
    }
    return 'bg-amber-100 text-amber-800 border border-amber-200';
  };

  return (
    <div className="space-y-7">
      {/* Header Halaman */}
      <header className="relative isolate overflow-hidden rounded-xl border border-emerald-100 bg-[#edf8f2] px-5 py-5 sm:px-7 sm:py-6">
        <div className="absolute inset-y-0 right-0 hidden w-[54%] sm:block">
          <Image
            src="/images/kos1.png"
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 48vw, 54vw"
            className="object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-linear-to-r from-[#edf8f2] via-[#edf8f2]/55 to-transparent" />
        </div>
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-[11px] font-bold uppercase text-emerald-800">
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              Ringkasan pengelolaan
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Selamat datang, {session.user.name?.split(' ')[0] || 'Admin'}
            </h1>
            <p className="mt-1 max-w-xl text-sm text-slate-600">
              Pantau properti, ketersediaan kamar, dan aktivitas pencari dari satu tempat.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard/pemilik/penghuni"
              className="inline-flex items-center gap-2 rounded-lg border border-white bg-white/90 px-3.5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-emerald-300"
            >
              <UsersRound className="h-4 w-4 text-emerald-700" />
              <span>Penghuni &amp; Tagihan</span>
              {duePaymentsCount > 0 && (
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700">{duePaymentsCount}</span>
              )}
            </Link>
            <Link
              href="/dashboard/pemilik/pesanan"
              className="inline-flex items-center gap-2 rounded-lg border border-white bg-white/90 px-3.5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-emerald-300"
            >
              <ClipboardList className="h-4 w-4 text-emerald-700" />
              <span>Pesanan Masuk</span>
              {pendingBookingsCount > 0 && (
                <span className="rounded-full bg-emerald-700 px-2 py-0.5 text-xs font-bold text-white">{pendingBookingsCount}</span>
              )}
            </Link>
            <Link
              href="/dashboard/pemilik/tambah-kos"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3.5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Kos</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Kartu Ringkasan KPI */}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="absolute -bottom-8 -right-7 h-20 w-20 rounded-full bg-emerald-50" />
          <div className="relative flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-slate-700">Total properti kos</span>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><Building2 className="h-5 w-5" /></span>
          </div>
          <p className="relative mt-2 text-3xl font-extrabold text-slate-950">{totalProperties}</p>
          <p className="relative mt-1 text-xs text-slate-500">{pendingProperties} menunggu verifikasi</p>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="absolute -bottom-8 -right-7 h-20 w-20 rounded-full bg-emerald-50" />
          <div className="relative flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-slate-700">Total sisa kamar</span>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><BedDouble className="h-5 w-5" /></span>
          </div>
          <p className="relative mt-2 text-3xl font-extrabold text-slate-950">{totalAvailableRooms}</p>
          <p className="relative mt-1 text-xs text-slate-500">Kamar siap ditempati</p>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="absolute -bottom-8 -right-7 h-20 w-20 rounded-full bg-emerald-50" />
          <div className="relative flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-slate-700">Properti terverifikasi</span>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><CheckCircle2 className="h-5 w-5" /></span>
          </div>
          <p className="relative mt-2 text-3xl font-extrabold text-slate-950">{approvedProperties}</p>
          <p className="relative mt-1 text-xs text-slate-500">Tampil di pencarian KosGo</p>
        </div>

        <Link href="/dashboard/pemilik/pesanan" className="relative overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-emerald-300 sm:p-5">
          <div className="absolute -bottom-8 -right-7 h-20 w-20 rounded-full bg-emerald-50" />
          <div className="relative flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-slate-700">Pesanan perlu dicek</span>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><ClipboardList className="h-5 w-5" /></span>
          </div>
          <p className="relative mt-2 text-3xl font-extrabold text-slate-950">{pendingBookingsCount}</p>
          <p className="relative mt-1 text-xs text-slate-500">Menunggu konfirmasi pemilik</p>
        </Link>
      </section>

      {/* Daftar Properti Kos */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
          <h2 className="border-l-4 border-emerald-600 pl-3 text-lg font-bold text-slate-950">Daftar Kos Anda</h2>
          {totalProperties > 0 && <span className="text-xs font-medium text-slate-500">Menampilkan {totalProperties} properti</span>}
        </header>

        {properties.length === 0 ? (
          <div className="p-8 text-center sm:p-10">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><Sparkles className="h-6 w-6" /></div>
            <h3 className="mt-3 text-base font-bold text-slate-900">Belum ada properti kos terdaftar</h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">Tambahkan properti pertama untuk mulai mengelola kamar, penghuni, dan pesanan.</p>
            <Link href="/dashboard/pemilik/tambah-kos" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800">
              <Plus className="h-4 w-4" /> Tambah kos pertama
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {properties.map((property) => {
              const roomsLeft = Number(property.availableRooms ?? 0);
              return (
                <article key={property.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:px-5">
                  <Image
                    src={property.images?.[0]?.url || '/images/kos1.png'}
                    alt={`Foto ${property.title}`}
                    width={288}
                    height={224}
                    sizes="(min-width: 640px) 144px, 100vw"
                    className="h-40 w-full shrink-0 rounded-lg object-cover sm:h-28 sm:w-36"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate text-lg font-bold text-slate-900">{property.title}</h3>
                        <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-500">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                          <span>{property.address}{property.city ? `, ${property.city}` : ''}</span>
                        </p>
                      </div>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${getStatusBadge(property.verificationStatus)}`}>
                        {property.verificationStatus === 'APPROVED' ? 'Aktif' : property.verificationStatus === 'REJECTED' ? 'Ditolak' : 'Menunggu'}
                      </span>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-3">
                      <div>
                        <p className="text-xs text-slate-500">Harga sewa</p>
                        <p className="mt-0.5 font-bold text-slate-900">Rp {Number(property.price || 0).toLocaleString('id-ID')}<span className="font-normal text-slate-500">/bln</span></p>
                      </div>
                      <div className="hidden h-9 w-px bg-slate-200 sm:block" />
                      <div>
                        <p className="text-xs text-slate-500">Sisa kamar</p>
                        <p className={`mt-0.5 font-bold ${roomsLeft > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{roomsLeft} kamar</p>
                      </div>
                    </div>
                  </div>
                  <Link
                    href={`/dashboard/pemilik/${property.id}/edit`}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-emerald-200 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    <Pencil className="h-4 w-4 text-emerald-700" /> Edit properti
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <InteractionTrendChart
        data={interactionTrend}
        range={range}
        totals={interactionTotals}
        changePercent={changePercent}
      />
    </div>
  );
}