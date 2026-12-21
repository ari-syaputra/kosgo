import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

const OWNER_ROLES = ["ADMIN_KOS", "PEMILIK"];
const PROPERTY_TYPES = ["PUTRA", "PUTRI", "CAMPUR"];

export async function POST(request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu." },
        { status: 401 },
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, role: true, isBlocked: true, ownerProfile: { select: { id: true } } },
    });

    if (!user || user.isBlocked) {
      return NextResponse.json(
        { error: "Akun tidak dapat mendaftarkan kost." },
        { status: 403 },
      );
    }

    if (OWNER_ROLES.includes(user.role) || user.ownerProfile) {
      return NextResponse.json(
        { error: "Akun ini sudah terdaftar sebagai pemilik kost." },
        { status: 409 },
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Data kost tidak valid." },
        { status: 400 },
      );
    }
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const type = typeof body?.type === "string" ? body.type : "";
    const address = typeof body?.address === "string" ? body.address.trim() : "";
    const city = typeof body?.city === "string" ? body.city.trim() : "";
    const description = typeof body?.description === "string" ? body.description.trim() : "";
    const mapsLink = typeof body?.mapsLink === "string" ? body.mapsLink.trim() : "";
    const hasLatitude = body?.latitude !== undefined && body?.latitude !== null && body?.latitude !== "";
    const hasLongitude = body?.longitude !== undefined && body?.longitude !== null && body?.longitude !== "";
    const latitude = hasLatitude ? Number(body.latitude) : null;
    const longitude = hasLongitude ? Number(body.longitude) : null;
    const price = Number(body?.price);
    const availableRooms = Number(body?.availableRooms);

    if (
      !name ||
      name.length > 191 ||
      !address ||
      address.length > 65535 ||
      !city ||
      city.length > 191 ||
      description.length > 65535 ||
      mapsLink.length > 65535 ||
      !PROPERTY_TYPES.includes(type)
    ) {
      return NextResponse.json(
        { error: "Nama, jenis, kota, dan alamat kost wajib diisi dengan benar." },
        { status: 400 },
      );
    }

    if (
      hasLatitude !== hasLongitude ||
      (hasLatitude && (!Number.isFinite(latitude) || Math.abs(latitude) > 90)) ||
      (hasLongitude && (!Number.isFinite(longitude) || Math.abs(longitude) > 180))
    ) {
      return NextResponse.json(
        { error: "Titik lokasi pada peta tidak valid." },
        { status: 400 },
      );
    }

    if (
      !Number.isInteger(price) ||
      price < 0 ||
      price > 2147483647 ||
      !Number.isInteger(availableRooms) ||
      availableRooms < 0 ||
      availableRooms > 2147483647
    ) {
      return NextResponse.json(
        { error: "Harga dan jumlah kamar harus berupa angka bulat nol atau lebih." },
        { status: 400 },
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.ownerProfile.create({
        data: {
          userId: user.id,
          businessName: name,
          verificationStatus: "PENDING",
        },
      });

      await tx.property.create({
        data: {
          ownerId: user.id,
          title: name,
          type,
          address,
          city,
          description: description || null,
          mapsLink: mapsLink || null,
          latitude,
          longitude,
          price,
          availableRooms,
          verificationStatus: "PENDING",
          isVerified: false,
        },
      });

      await tx.user.update({
        where: { id: user.id },
        data: { role: "ADMIN_KOS" },
      });
    });

    return NextResponse.json(
      { message: "Kost berhasil didaftarkan dan sedang menunggu verifikasi." },
      { status: 201 },
    );
  } catch (error) {
    console.error("Error onboarding pemilik kost:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server saat mendaftarkan kost." },
      { status: 500 },
    );
  }
}
