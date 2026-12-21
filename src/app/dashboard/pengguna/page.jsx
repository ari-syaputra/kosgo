import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import PenggunaNavbar from '@/components/pencari/PenggunaNavbar';
import HeroSection from '@/components/landing/HeroSection';
import DaftarKostSection from '@/components/DaftarKostSection';
import PopularLinks from '@/components/landing/PopularLinks';

export const dynamic = 'force-dynamic';

const OWNER_ROLES = ['PEMILIK', 'ADMIN_KOS'];

export default async function PenggunaDashboardPage({ searchParams }) {
  // 1. Cek sesi login dari server
  const session = await auth();
  if (!session?.user?.id && !session?.user?.email) {
    redirect('/login?callbackUrl=%2Fdashboard%2Fpengguna');
  }

  // 2. Ambil data pengguna langsung dari database lewat Prisma
  const dbUser = await prisma.user.findFirst({
    where: session.user.id
      ? { id: session.user.id }
      : { email: session.user.email.toLowerCase() },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
    },
  });

  if (!dbUser) {
    redirect('/login?callbackUrl=%2Fdashboard%2Fpengguna');
  }

  // 3. Jika role adalah pemilik/admin kos, arahkan ke dashboard pemilik
  if (OWNER_ROLES.includes(dbUser.role)) {
    redirect('/dashboard/pemilik');
  }

  // Next.js 15+: searchParams berupa Promise
  const resolvedParams = await searchParams;
  const isSearching = Boolean(
    resolvedParams?.q || resolvedParams?.date || resolvedParams?.type
  );

  // 4. Ambil daftar properti dari database (hilangkan filter verificationStatus jika ingin PENDING juga langsung tampil)
  const properties = await prisma.property.findMany({
    where: {
      verificationStatus: { in: ['APPROVED', 'PENDING'] },
    },
    orderBy: { createdAt: 'desc' },
    include: {
      rooms: true,
      images: { orderBy: { sortOrder: 'asc' } },
      owner: {
        select: {
          id: true,
          name: true,
          phone: true,
        },
      },
    },
  });

  const serializedProperties = JSON.parse(JSON.stringify(properties));

  return (
    <div className="flex flex-col min-h-screen bg-white text-slate-800">
      <PenggunaNavbar user={dbUser} />
      <HeroSection />
      <DaftarKostSection
        initialProperties={serializedProperties}
      />
      {!isSearching && <PopularLinks />}
    </div>
  );
}