import { notFound, redirect } from 'next/navigation';
import PropertyForm from '@/components/pemilik/PropertyForm';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';

export default async function EditKosPage({ params }) {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');

  const isOwner =
    session.user.role === 'ADMIN_KOS' || session.user.role === 'PEMILIK';
  if (!isOwner) redirect('/dashboard/pengguna');

  const resolvedParams = await params;
  const id = resolvedParams?.id;
  if (!id) notFound();

  const property = await db.property.findFirst({
    where: { id, ownerId: session.user.id },
    include: {
      images: {
        select: {
          url: true,
          cloudinaryPublicId: true,
          sortOrder: true,
        },
        orderBy: { sortOrder: 'asc' },
      },
      rooms: {
        select: {
          id: true,
          name: true,
          description: true,
          price: true,
          availableRooms: true,
          capacity: true,
          facilities: true,
          images: {
            select: { url: true, cloudinaryPublicId: true, sortOrder: true },
            orderBy: { sortOrder: 'asc' },
          },
        },
        orderBy: { name: 'asc' },
      },
    },
  });
  if (!property) notFound();

  const initialProperty = {
    id: property.id,
    title: property.title,
    type: property.type,
    contactName: property.contactName || '',
    contactPhone: property.contactPhone || '',
    city: property.city || '',
    address: property.address,
    latitude: property.latitude,
    longitude: property.longitude,
    mapsLink: property.mapsLink || '',
    description: property.description,
    facilities: property.facilities || '',
    images: (property.images || []).map((image) => ({
      url: image.url,
      cloudinaryPublicId: image.cloudinaryPublicId,
      sortOrder: image.sortOrder,
    })),
    rooms: (property.rooms || []).map((room) => ({
      id: room.id,
      roomNumber: room.name || '',
      price: room.price?.toString() ?? '',
      capacity: '1',
      availableCount: String(room.availableRooms ?? 0),
      facilities: Array.isArray(room.facilities) ? room.facilities : [],
      images: room.images || [],
    })),
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 pb-8">
      <div>
        <header>
          <p className="text-xs font-bold uppercase tracking-wider text-[#008e85]">
            Kelola properti
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Edit data kos
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Perbarui informasi properti dan tipe kamar Anda.
          </p>
        </header>
      </div>

      <PropertyForm initialProperty={initialProperty} />
    </div>
  );
}