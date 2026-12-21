import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { calculateDistance, getCoordinates } from '@/lib/geocoding';
import { validatePropertyInput } from '@/lib/property-input';

const OWNER_ROLES = ['ADMIN_KOS', 'PEMILIK'];

function buildPropertyDescription(property) {
  const extraInfo = [
    property.contactName ? `Pengelola: ${property.contactName}` : '',
    property.contactPhone ? `Kontak: ${property.contactPhone}` : '',
    Array.isArray(property.facilities) && property.facilities.length
      ? `Fasilitas Umum: ${property.facilities.join(', ')}`
      : '',
  ].filter(Boolean);

  return [property.description?.trim(), ...extraInfo].filter(Boolean).join('\n\n') || null;
}

function formatRoomsForPrisma(rooms) {
  return rooms.map((room) => {
    const price = Math.max(0, Math.round(Number(room.price) || 0));
    const availableRooms = Math.max(0, parseInt(room.availableCount, 10) || 0);
    const details = [
      room.capacity ? `Kapasitas: ${room.capacity} orang` : '',
      Array.isArray(room.facilities) && room.facilities.length
        ? `Fasilitas: ${room.facilities.join(', ')}`
        : '',
    ].filter(Boolean);

    return {
      name: String(room.roomNumber || 'Tipe Kamar').trim(),
      description: details.length ? details.join(' | ') : null,
      capacity: Number(room.capacity) || 1,
      facilities: room.facilities,
      price,
      availableRooms,
      images: room.images || [],
    };
  });
}

function parseRadius(rawRadius) {
  const parsed = Number.parseFloat(rawRadius || '10');
  if (!Number.isFinite(parsed) || parsed <= 0) return 10;
  return Math.min(parsed, 100);
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const searchLocation = searchParams.get('location')?.trim();
    const maxRadius = parseRadius(searchParams.get('radius'));
    const availableOnly = searchParams.get('availableOnly') === 'true';

    const where = {
      verificationStatus: 'APPROVED',
      ...(availableOnly ? { availableRooms: { gt: 0 } } : {}),
    };

    let properties = await db.property.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        rooms: { include: { images: { orderBy: { sortOrder: 'asc' } } } },
        images: { orderBy: { sortOrder: 'asc' } },
      },
    });

    if (searchLocation) {
      const targetCoords = await getCoordinates(searchLocation);
      if (targetCoords) {
        properties = properties
          .map((prop) => {
            if (prop.latitude == null || prop.longitude == null) return null;
            const distance = calculateDistance(
              targetCoords.lat,
              targetCoords.lon,
              prop.latitude,
              prop.longitude
            );
            if (distance == null || !Number.isFinite(distance)) return null;
            return { ...prop, distance: Number.parseFloat(distance.toFixed(2)) };
          })
          .filter((prop) => prop && prop.distance <= maxRadius)
          .sort((a, b) => a.distance - b.distance);
      }
    }

    return NextResponse.json({ success: true, data: properties });
  } catch (error) {
    console.error('Gagal mengambil data properti:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal mengambil data properti' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const session = await auth();
  console.log('CEK SESSION POST:', {
    userId: session?.user?.id,
    email: session?.user?.email,
    role: session?.user?.role,
  });

  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
  }
  if (!OWNER_ROLES.includes(session.user.role)) {
    return NextResponse.json({ error: 'Akses hanya untuk admin atau pemilik kos.' }, { status: 403 });
  }

  let input;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format data tidak valid.' }, { status: 400 });
  }

  const validation = validatePropertyInput(input);
  if (validation.error) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const property = validation.data;
  const coordinates = property.latitude !== null && property.longitude !== null
    ? { lat: property.latitude, lon: property.longitude }
    : await getCoordinates(`${property.address}, ${property.city}`);
  const hasValidCoordinates = Boolean(
    coordinates &&
    Number.isFinite(coordinates.lat) &&
    Number.isFinite(coordinates.lon) &&
    Math.abs(coordinates.lat) <= 90 &&
    Math.abs(coordinates.lon) <= 180
  );

  const formattedRooms = formatRoomsForPrisma(property.rooms || []);
  const totalAvailableRooms = formattedRooms.reduce((sum, r) => sum + r.availableRooms, 0);
  const minPrice = formattedRooms.length
    ? Math.min(...formattedRooms.map((r) => r.price))
    : 0;

  try {
    const created = await db.property.create({
      data: {
        ownerId: session.user.id,
        title: property.title,
        type: property.type,
        address: property.address,
        city: property.city,
        contactName: property.contactName,
        contactPhone: property.contactPhone,
        facilities: property.facilities,
        description: buildPropertyDescription(property),
        price: Number.isFinite(minPrice) ? minPrice : 0,
        availableRooms: totalAvailableRooms,
        latitude: hasValidCoordinates ? coordinates.lat : null,
        longitude: hasValidCoordinates ? coordinates.lon : null,
        verificationStatus: 'APPROVED',
        isVerified: true,
        images: {
          create: (property.images || []).map((image, index) => ({
            url: image.url,
            cloudinaryPublicId: image.publicId,
            sortOrder: index,
          })),
        },
        rooms: {
          create: formattedRooms.map(({ images, ...room }) => ({
            ...room,
            images: {
              create: images.map((image, index) => ({
                url: image.url,
                cloudinaryPublicId: image.publicId,
                sortOrder: index,
              })),
            },
          })),
        },
      },
      select: { id: true, title: true, verificationStatus: true, isVerified: true },
    });

    revalidatePath('/dashboard/pemilik');
    revalidatePath('/dashboard/pengguna');
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    console.error('Gagal menambahkan properti kos:', error);
    return NextResponse.json(
      { error: 'Data kos gagal disimpan. Silakan coba lagi.' },
      { status: 500 }
    );
  }
}