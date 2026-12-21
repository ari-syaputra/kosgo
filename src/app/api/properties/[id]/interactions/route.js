import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';

const ALLOWED_TYPES = new Set(['VIEW', 'CONTACT_OWNER']);

export async function POST(request, { params }) {
  const { id } = await params;
  const propertyId = String(id || '').trim();
  const body = await request.json().catch(() => null);
  const type = String(body?.type || '').toUpperCase();

  if (!propertyId || !ALLOWED_TYPES.has(type)) {
    return NextResponse.json({ error: 'Interaksi tidak valid.' }, { status: 400 });
  }

  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    select: { id: true },
  });
  if (!property) {
    return NextResponse.json({ error: 'Properti tidak ditemukan.' }, { status: 404 });
  }

  const session = await auth();
  await prisma.propertyInteraction.create({
    data: {
      propertyId,
      type,
      userId: session?.user?.id || null,
    },
  });

  return NextResponse.json({ success: true }, { status: 201 });
}