const PROPERTY_TYPES = new Set(['PUTRA', 'PUTRI', 'CAMPUR', 'APARTEMEN']);
const PROPERTY_FACILITIES = new Set([
  'Parkir motor',
  'Parkir mobil',
  'Dapur bersama',
  'Ruang tamu',
  'CCTV',
  'Laundry',
]);
const ROOM_FACILITIES = new Set([
  'AC',
  'WiFi',
  'Kamar mandi dalam',
  'Kasur',
  'Lemari',
  'Meja belajar',
]);

function isText(value, maxLength) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLength;
}

function isCloudinaryImage(image, cloudName) {
  if (
    !image ||
    typeof image.url !== 'string' ||
    typeof image.publicId !== 'string' ||
    !image.publicId.trim() ||
    image.publicId.length > 191
  ) {
    return false;
  }

  try {
    const url = new URL(image.url);
    return (
      url.protocol === 'https:' &&
      url.hostname === 'res.cloudinary.com' &&
      !url.port &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      url.pathname.startsWith(`/${cloudName}/image/upload/`)
    );
  } catch {
    return false;
  }
}

export function validatePropertyInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { error: 'Data kos tidak valid.' };
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const phone = typeof input.contactPhone === 'string' ? input.contactPhone.trim() : '';
  const phoneDigits = phone.replace(/\D/g, '');

  if (
    !isText(input.title, 100) ||
    !isText(input.address, 191) ||
    !isText(input.city, 100) ||
    !isText(input.description, 5000) ||
    !isText(input.contactName, 191) ||
    !PROPERTY_TYPES.has(input.type)
  ) {
    return { error: 'Lengkapi nama, alamat, kota, tipe, deskripsi, dan kontak pemilik.' };
  }

  if (
    phone.length > 32 ||
    !/^\+?[0-9\s()-]+$/.test(phone) ||
    phoneDigits.length < 8 ||
    phoneDigits.length > 15
  ) {
    return { error: 'Nomor HP/WhatsApp harus berisi 8 sampai 15 digit.' };
  }

  if (
    !Array.isArray(input.facilities) ||
    input.facilities.some((facility) => !PROPERTY_FACILITIES.has(facility))
  ) {
    return { error: 'Pilihan fasilitas umum tidak valid.' };
  }

  const hasLatitude = input.latitude !== undefined && input.latitude !== null && input.latitude !== '';
  const hasLongitude = input.longitude !== undefined && input.longitude !== null && input.longitude !== '';
  const latitude = hasLatitude ? Number(input.latitude) : null;
  const longitude = hasLongitude ? Number(input.longitude) : null;
  if (
    hasLatitude !== hasLongitude ||
    (hasLatitude && (!Number.isFinite(latitude) || Math.abs(latitude) > 90)) ||
    (hasLongitude && (!Number.isFinite(longitude) || Math.abs(longitude) > 180))
  ) {
    return { error: 'Titik lokasi pada peta tidak valid.' };
  }

  if (
    !cloudName ||
    !Array.isArray(input.images) ||
    input.images.length < 1 ||
    input.images.length > 6 ||
    input.images.some((image) => !isCloudinaryImage(image, cloudName))
  ) {
    return { error: 'Unggah 1 sampai 6 foto valid melalui Cloudinary.' };
  }

  const publicIds = input.images.map((image) => image.publicId);
  if (new Set(publicIds).size !== publicIds.length) {
    return { error: 'Foto yang sama tidak dapat ditambahkan lebih dari sekali.' };
  }

  if (!Array.isArray(input.rooms) || input.rooms.length < 1 || input.rooms.length > 20) {
    return { error: 'Tambahkan minimal 1 dan maksimal 20 tipe kamar.' };
  }

  const roomNames = new Set();
  const rooms = [];
  for (const room of input.rooms) {
    if (!room || typeof room !== 'object' || Array.isArray(room)) {
      return { error: 'Data tipe kamar tidak valid.' };
    }

    const name = typeof room.roomNumber === 'string' ? room.roomNumber.trim() : '';
    const price = String(room.price ?? '').trim();
    const capacity = Number(room.capacity);
    const availableCount = Number(room.availableCount);
    const facilities = room.facilities;
    const images = room.images === undefined ? [] : room.images;

    if (!isText(name, 191) || roomNames.has(name.toLowerCase())) {
      return { error: 'Nama tipe kamar wajib diisi dan tidak boleh duplikat.' };
    }
    if (!/^\d{1,10}(\.\d{1,2})?$/.test(price) || Number(price) <= 0) {
      return { error: `Harga untuk kamar "${name}" tidak valid.` };
    }
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 20) {
      return { error: `Kapasitas kamar "${name}" harus antara 1 dan 20 orang.` };
    }
    if (!Number.isInteger(availableCount) || availableCount < 0 || availableCount > 500) {
      return { error: `Stok kamar "${name}" harus antara 0 dan 500.` };
    }
    if (
      !Array.isArray(facilities) ||
      facilities.some((facility) => !ROOM_FACILITIES.has(facility))
    ) {
      return { error: `Fasilitas kamar "${name}" tidak valid.` };
    }
    if (
      !Array.isArray(images) ||
      images.length > 6 ||
      images.some((image) => !isCloudinaryImage(image, cloudName)) ||
      new Set(images.map((image) => image.publicId)).size !== images.length
    ) {
      return { error: `Foto kamar "${name}" tidak valid. Maksimal 6 foto.` };
    }

    roomNames.add(name.toLowerCase());
    rooms.push({
      id: typeof room.id === 'string' ? room.id : undefined,
      roomNumber: name,
      price,
      capacity,
      availableCount,
      facilities: [...new Set(facilities)],
      images,
    });
  }

  return {
    data: {
      title: input.title.trim(),
      type: input.type,
      contactName: input.contactName.trim(),
      contactPhone: phone,
      address: input.address.trim(),
      city: input.city.trim(),
      description: input.description.trim(),
      facilities: [...new Set(input.facilities)],
      images: input.images,
      latitude,
      longitude,
      rooms,
    },
  };
}
