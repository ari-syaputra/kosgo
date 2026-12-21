import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import TenantManagementClient from '@/components/pemilik/TenantManagementClient';

export const dynamic = 'force-dynamic';

export default async function PemilikPenghuniPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
  if (!['ADMIN_KOS', 'PEMILIK'].includes(session.user.role)) {
    redirect('/dashboard/pengguna');
  }

  const properties = await prisma.property.findMany({
    where: { ownerId: session.user.id },
    select: { id: true, title: true },
    orderBy: { title: 'asc' },
  });

  return <TenantManagementClient properties={properties} />;
}