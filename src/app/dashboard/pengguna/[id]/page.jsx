import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { kostData } from '@/data/kostData';
import DetailKostClient from '@/components/pencari/DetailKostClient';

export const dynamic = 'force-dynamic';

const OWNER_ROLES = ['PEMILIK', 'ADMIN_KOS'];

function formatDbPropertyForDetail(property) {
  const numericPrice = Number(property.price || 0);
  const rooms = Array.isArray(property.rooms)
    ? property.rooms.map((room) => ({
        id: room.id,
        name: room.name || 'Tipe Kamar',
        price: Number(room.price || 0),
        capacity: Number(room.capacity || 1),
        availableRooms: Number(room.availableRooms || 0),
        facilities: Array.isArray(room.facilities) ? room.facilities : [],
        images: Array.isArray(room.images)
          ? room.images.map((image) => image.url).filter(Boolean)
          : [],
      }))
    : [];
  const availableCount = rooms.length
    ? rooms.reduce((total, room) => total + room.availableRooms, 0)
    : Number(property.availableRooms ?? 0);
  const rawType = String(property.type || 'CAMPUR').toUpperCase();

  const genderMap = {
    PUTRA: 'Putra',
    PUTRI: 'Putri',
    CAMPUR: 'Campur',
    APARTEMEN: 'Campur',
  };

  const images = Array.isArray(property.images)
    ? property.images.map((img) => img.url).filter(Boolean)
    : [];

  return {
    id: property.id,
    title: property.title || 'Properti Kos',
    location: [property.address, property.city].filter(Boolean).join(', ') || '-',
    city: property.city || '',
    address: property.address || '',
    description: property.description || '',
    price: numericPrice,
    priceFormatted: numericPrice.toLocaleString('id-ID'),
    availableRooms: availableCount,
    remaining: availableCount > 0 ? `Sisa ${availableCount} kamar` : 'Sudah penuh',
    type: rawType === 'APARTEMEN' ? 'Apartemen' : 'Kost',
    gender: genderMap[rawType] || 'Campur',
    category: rawType.toLowerCase(),
    views: Number(property.views ?? 0),
    image: images[0] || '/images/kos1.png',
    images,
    rooms,
    ownerName: property.owner?.name || 'Pengelola Kos',
    ownerPhone: property.owner?.phone || '',
    latitude: property.latitude,
    longitude: property.longitude,
  };
}

export default async function DetailKostPenggunaPage({ params, searchParams }) {
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const defaultDate = resolvedSearchParams?.date || '';

  const session = await auth();
  if (!session?.user?.id && !session?.user?.email) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/dashboard/pengguna/${id}`)}`);
  }

  if (OWNER_ROLES.includes(session?.user?.role)) {
    redirect('/dashboard/pemilik');
  }

  let kost = null;

  try {
    const dbProperty = await prisma.property.findUnique({
      where: { id: String(id) },
      include: {
        rooms: {
          include: {
            images: { orderBy: { sortOrder: 'asc' } },
          },
          orderBy: { name: 'asc' },
        },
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

    if (dbProperty) {
      kost = formatDbPropertyForDetail(dbProperty);
    }
  } catch (error) {
    console.error('Gagal mengambil detail properti dari database:', error);
  }

  if (!kost && Array.isArray(kostData)) {
    kost = kostData.find((item) => String(item.id) === String(id)) || null;
  }

  const serializedKost = kost ? JSON.parse(JSON.stringify(kost)) : null;

  return (
    <DetailKostClient
      kost={serializedKost}
      kostId={String(id)}
      defaultDate={defaultDate}
    />
  );
}