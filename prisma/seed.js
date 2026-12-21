const { loadEnvConfig } = require('@next/env');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

loadEnvConfig(process.cwd());

if (process.env.NODE_ENV === 'production') {
  throw new Error('Demo seeding is disabled in production.');
}

const prisma = new PrismaClient();
const demoPassword = process.env.KOSGO_DEMO_PASSWORD || 'KosGo2026Demo!';

const properties = [
  {
    id: 'kosgo-demo-kost-melati',
    title: 'Kost Melati Putri',
    type: 'PUTRI',
    address: 'Jl. Taman Siswa No. 42, Wirogunan',
    city: 'Yogyakarta',
    latitude: -7.8106,
    longitude: 110.3792,
    price: 850000,
    availableRooms: 4,
    description: 'Kost putri nyaman dengan area bersama dan akses mudah ke pusat kota.',
    mapsLink: 'https://maps.google.com/?q=-7.8106,110.3792',
    image: '/images/kos1.png',
  },
  {
    id: 'kosgo-demo-kost-arjuna',
    title: 'Kost Arjuna Seturan',
    type: 'PUTRA',
    address: 'Jl. Seturan Raya No. 18, Caturtunggal',
    city: 'Sleman',
    latitude: -7.7652,
    longitude: 110.4084,
    price: 1100000,
    availableRooms: 3,
    description: 'Kamar berperabot dekat kampus dan pilihan tempat makan.',
    mapsLink: 'https://maps.google.com/?q=-7.7652,110.4084',
    image: '/images/kos2.png',
  },
  {
    id: 'kosgo-demo-kost-purnama',
    title: 'Kost Purnama Gejayan',
    type: 'CAMPUR',
    address: 'Jl. Affandi No. 27, Santren',
    city: 'Sleman',
    latitude: -7.7738,
    longitude: 110.3898,
    price: 1350000,
    availableRooms: 2,
    description: 'Kost campur dengan ruang komunal dan akses transportasi yang praktis.',
    mapsLink: 'https://maps.google.com/?q=-7.7738,110.3898',
    image: '/images/kos3.png',
  },
];

async function main() {
  const password = await bcrypt.hash(demoPassword, 12);
  const seekerEmail = (process.env.KOSGO_DEMO_SEEKER_EMAIL || 'pencari.demo@kosgo.local').toLowerCase();
  const ownerEmail = (process.env.KOSGO_DEMO_OWNER_EMAIL || 'pemilik.demo@kosgo.local').toLowerCase();
  const ownerPhone = process.env.KOSGO_DEMO_OWNER_PHONE || null;

  const seeker = await prisma.user.upsert({
    where: { email: seekerEmail },
    update: {
      name: 'Pengguna Demo',
      password,
      role: 'PENGGUNA_UMUM',
      isBlocked: false,
    },
    create: {
      name: 'Pengguna Demo',
      email: seekerEmail,
      password,
      role: 'PENGGUNA_UMUM',
    },
  });

  await prisma.seekerProfile.upsert({
    where: { userId: seeker.id },
    update: {},
    create: { userId: seeker.id },
  });

  const owner = await prisma.user.upsert({
    where: { email: ownerEmail },
    update: {
      name: 'Pemilik Demo KosGo',
      password,
      phone: ownerPhone,
      role: 'ADMIN_KOS',
      isBlocked: false,
    },
    create: {
      name: 'Pemilik Demo KosGo',
      email: ownerEmail,
      password,
      phone: ownerPhone,
      role: 'ADMIN_KOS',
    },
  });

  await prisma.ownerProfile.upsert({
    where: { userId: owner.id },
    update: {
      businessName: 'KosGo Demo',
      verificationStatus: 'APPROVED',
    },
    create: {
      userId: owner.id,
      businessName: 'KosGo Demo',
      verificationStatus: 'APPROVED',
    },
  });

  for (const property of properties) {
    const savedProperty = await prisma.property.upsert({
      where: { id: property.id },
      update: {
        ownerId: owner.id,
        title: property.title,
        type: property.type,
        address: property.address,
        city: property.city,
        latitude: property.latitude,
        longitude: property.longitude,
        price: property.price,
        availableRooms: property.availableRooms,
        description: property.description,
        mapsLink: property.mapsLink,
        verificationStatus: 'APPROVED',
        isVerified: true,
      },
      create: {
        id: property.id,
        ownerId: owner.id,
        title: property.title,
        type: property.type,
        address: property.address,
        city: property.city,
        latitude: property.latitude,
        longitude: property.longitude,
        price: property.price,
        availableRooms: property.availableRooms,
        description: property.description,
        mapsLink: property.mapsLink,
        verificationStatus: 'APPROVED',
        isVerified: true,
      },
    });

    await prisma.propertyImage.deleteMany({ where: { propertyId: savedProperty.id } });
    await prisma.propertyImage.create({
      data: { propertyId: savedProperty.id, url: property.image, sortOrder: 0 },
    });

    await prisma.room.deleteMany({ where: { propertyId: savedProperty.id } });
    await prisma.room.create({
      data: {
        propertyId: savedProperty.id,
        name: 'Kamar tersedia',
        description: 'Unit demo untuk contoh ketersediaan kamar.',
        price: property.price,
        availableRooms: property.availableRooms,
      },
    });
  }

  console.log('Seed selesai: 2 akun demo dan 3 properti siap digunakan.');
}

main()
  .catch((error) => {
    console.error('Seed gagal:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });