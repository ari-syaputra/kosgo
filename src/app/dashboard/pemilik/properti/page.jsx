import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Plus } from 'lucide-react';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import PropertyList from '@/components/pemilik/PropertyList';

const OWNER_ROLES = ['ADMIN_KOS', 'PEMILIK'];

export default async function KelolaPropertiPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
  if (!OWNER_ROLES.includes(session.user.role)) redirect('/dashboard/pengguna');

  const properties = await prisma.property.findMany({
    where: { ownerId: session.user.id },
    orderBy: { updatedAt: 'desc' },
    include: {
      images: { orderBy: { sortOrder: 'asc' }, take: 1 },
      rooms: {
        select: {
          id: true,
          name: true,
          price: true,
          capacity: true,
          availableRooms: true,
          facilities: true,
          images: {
            select: { url: true },
            orderBy: { sortOrder: 'asc' },
          },
        },
        orderBy: { name: 'asc' },
      },
    },
  });

  const propertyRows = properties.map((property) => {
    const roomPrices = property.rooms.map((room) => room.price).filter((price) => price > 0);
    const startingPrice = roomPrices.length
      ? Math.min(...roomPrices)
      : property.price > 0 ? property.price : null;
    return {
      ...property,
      roomCount: property.rooms.length,
      startingPrice,
    };
  });

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase text-emerald-800">Inventaris kos</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Kelola Properti</h1>
          <p className="mt-1 text-sm text-slate-600">Edit detail, pantau status, atau hapus properti yang tidak digunakan.</p>
        </div>
        <Link href="/dashboard/pemilik/tambah-kos" className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800">
          <Plus className="h-4 w-4" /> Tambah properti
        </Link>
      </header>
      <PropertyList properties={propertyRows} />
    </div>
  );
}
