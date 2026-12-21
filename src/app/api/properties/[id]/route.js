import { Prisma } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { getCoordinates } from '@/lib/geocoding';
import { validatePropertyInput } from '@/lib/property-input';

const ALLOWED_ROLES = ['PEMILIK', 'ADMIN_KOS'];

async function getOwnerSession() {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 }) };
  }
  if (!ALLOWED_ROLES.includes(session.user.role)) {
    return { error: NextResponse.json({ error: 'Akses hanya untuk pemilik kos.' }, { status: 403 }) };
  }
  return { userId: session.user.id };
}

function buildPropertyDescription(property) {
  return property.description?.trim() || null;
}

function formatRoomItem(room) {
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
}

export async function PATCH(request, { params }) {
  const owner = await getOwnerSession();
  if (owner.error) return owner.error;

  const { id } = await params;
  const currentProperty = await db.property.findFirst({
    where: { id, ownerId: owner.userId },
    select: {
      id: true,
      verificationStatus: true,
      rooms: { select: { id: true } },
    },
  });
  if (!currentProperty) {
    return NextResponse.json({ error: 'Data kos tidak ditemukan.' }, { status: 404 });
  }

  let input;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format data tidak valid.' }, { status: 400 });
  }

  if (input?.action === 'publish') {
    if (currentProperty.verificationStatus !== 'PENDING') {
      return NextResponse.json(
        { error: 'Hanya kos berstatus menunggu yang dapat diluncurkan.' },
        { status: 409 }
      );
    }

    try {
      const publishedProperty = await db.property.update({
        where: { id },
        data: { verificationStatus: 'APPROVED', isVerified: true },
        select: { id: true, verificationStatus: true },
      });

      revalidatePath('/');
      revalidatePath('/dashboard/pemilik');
      revalidatePath('/dashboard/pemilik/properti');
      revalidatePath('/api/properties');
      return NextResponse.json({ success: true, data: publishedProperty });
    } catch (error) {
      console.error('Gagal meluncurkan properti kos:', error);
      return NextResponse.json(
        { error: 'Kos gagal diluncurkan. Silakan coba lagi.' },
        { status: 500 }
      );
    }
  }

  const validation = validatePropertyInput(input);
  if (validation.error) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const property = validation.data;
  const existingRoomIds = new Set(currentProperty.rooms.map((room) => room.id));
  const submittedRoomIds = (property.rooms || [])
    .map((room) => room.id)
    .filter(Boolean);

  if (submittedRoomIds.some((roomId) => !existingRoomIds.has(roomId))) {
    return NextResponse.json({ error: 'Tipe kamar tidak valid untuk kos ini.' }, { status: 400 });
  }
  if (new Set(submittedRoomIds).size !== submittedRoomIds.length) {
    return NextResponse.json({ error: 'Tipe kamar duplikat.' }, { status: 400 });
  }

  const removedRoomIds = [...existingRoomIds].filter(
    (roomId) => !submittedRoomIds.includes(roomId)
  );

  const coordinates = property.latitude !== null && property.longitude !== null
    ? { lat: property.latitude, lon: property.longitude }
    : await getCoordinates(`${property.address}, ${property.city}`);
  if (
    !coordinates ||
    !Number.isFinite(coordinates.lat) ||
    !Number.isFinite(coordinates.lon) ||
    Math.abs(coordinates.lat) > 90 ||
    Math.abs(coordinates.lon) > 180
  ) {
    return NextResponse.json(
      { error: 'Alamat tidak dapat ditemukan. Periksa alamat dan kota.' },
      { status: 422 }
    );
  }

  const formattedRooms = (property.rooms || []).map((room) => ({
    id: room.id,
    ...formatRoomItem(room),
  }));
  const totalAvailableRooms = formattedRooms.reduce((sum, r) => sum + r.availableRooms, 0);
  const minPrice = formattedRooms.length
    ? Math.min(...formattedRooms.map((r) => r.price))
    : 0;

  try {
    await db.$transaction(async (transaction) => {
      await transaction.property.update({
        where: { id },
        data: {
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
          latitude: coordinates.lat,
          longitude: coordinates.lon,
        },
      });

      await transaction.propertyImage.deleteMany({ where: { propertyId: id } });
      await transaction.propertyImage.createMany({
        data: (property.images || []).map((image, index) => ({
          propertyId: id,
          url: image.url,
            cloudinaryPublicId: image.publicId,
          sortOrder: index,
        })),
      });

      if (removedRoomIds.length > 0) {
        await transaction.room.deleteMany({
          where: { propertyId: id, id: { in: removedRoomIds } },
        });
      }

      for (const room of formattedRooms) {
        const { images, ...roomFields } = room;
        const roomData = {
          ...roomFields,
        };

        if (room.id) {
          await transaction.room.update({ where: { id: room.id }, data: roomData });
          await transaction.roomImage.deleteMany({ where: { roomId: room.id } });
          if (images.length > 0) {
            await transaction.roomImage.createMany({
              data: images.map((image, index) => ({
                roomId: room.id,
                url: image.url,
                cloudinaryPublicId: image.publicId,
                sortOrder: index,
              })),
            });
          }
        } else {
          const createdRoom = await transaction.room.create({
            data: { ...roomData, propertyId: id },
            select: { id: true },
          });
          if (images.length > 0) {
            await transaction.roomImage.createMany({
              data: images.map((image, index) => ({
                roomId: createdRoom.id,
                url: image.url,
                cloudinaryPublicId: image.publicId,
                sortOrder: index,
              })),
            });
          }
        }
      }
    });

    revalidatePath('/dashboard/pemilik');
    revalidatePath('/api/properties');
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Gagal memperbarui properti kos:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
      return NextResponse.json(
        { error: 'Tipe kamar tidak dapat dihapus karena terkait data lain.' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: 'Data kos gagal diperbarui. Silakan coba lagi.' },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, { params }) {
  const owner = await getOwnerSession();
  if (owner.error) return owner.error;

  const { id } = await params;
  const property = await db.property.findFirst({
    where: { id, ownerId: owner.userId },
    select: { id: true },
  });
  if (!property) {
    return NextResponse.json({ error: 'Data kos tidak ditemukan.' }, { status: 404 });
  }

  const bookingCount = await db.booking.count({
    where: { propertyId: id },
  });
  if (bookingCount > 0) {
    return NextResponse.json(
      { error: 'Kos yang memiliki riwayat booking tidak dapat dihapus.' },
      { status: 409 }
    );
  }

  try {
    await db.property.delete({ where: { id } });
    revalidatePath('/dashboard/pemilik');
    revalidatePath('/api/properties');
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Gagal menghapus properti kos:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
      return NextResponse.json(
        { error: 'Kos yang memiliki riwayat booking tidak dapat dihapus.' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: 'Data kos gagal dihapus. Silakan coba lagi.' },
      { status: 500 }
    );
  }
}