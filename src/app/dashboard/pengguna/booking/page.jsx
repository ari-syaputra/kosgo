import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import PenggunaNavbar from '@/components/pencari/PenggunaNavbar';
import RiwayatBookingClient from '@/components/pencari/RiwayatBookingClient';

export const dynamic = 'force-dynamic';

const OWNER_ROLES = ['PEMILIK', 'ADMIN_KOS'];

export default async function PenggunaBookingPage() {
  const session = await auth();
  if (!session?.user?.id && !session?.user?.email) {
    redirect('/login?callbackUrl=%2Fdashboard%2Fpengguna%2Fbooking');
  }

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
    redirect('/login?callbackUrl=%2Fdashboard%2Fpengguna%2Fbooking');
  }

  if (OWNER_ROLES.includes(dbUser.role)) {
    redirect('/dashboard/pemilik');
  }

  const bookings = await prisma.booking.findMany({
    where: { userId: dbUser.id },
    orderBy: { createdAt: 'desc' },
    include: {
      property: {
        select: {
          id: true,
          title: true,
          city: true,
          address: true,
          price: true,
          type: true,
          images: {
            orderBy: { sortOrder: 'asc' },
            take: 1,
          },
          owner: {
            select: {
              name: true,
              phone: true,
            },
          },
        },
      },
      room: {
        select: {
          id: true,
          name: true,
          availableRooms: true,
          images: {
            select: { url: true },
            orderBy: { sortOrder: 'asc' },
          },
        },
      },
    },
  });

  const serializedBookings = JSON.parse(JSON.stringify(bookings));

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      <PenggunaNavbar user={dbUser} />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <RiwayatBookingClient initialBookings={serializedBookings} />
      </main>
    </div>
  );
}