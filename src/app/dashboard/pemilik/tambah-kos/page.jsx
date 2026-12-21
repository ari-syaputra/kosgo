import { redirect } from 'next/navigation';
import PropertyForm from '@/components/pemilik/PropertyForm';
import { auth } from '@/lib/auth';

export default async function TambahKosPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect('/login');
  }

  const isOwner =
    session.user.role === 'ADMIN_KOS' || session.user.role === 'PEMILIK';

  if (!isOwner) {
    redirect('/dashboard/pengguna');
  }

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 pb-8">
      <div>
        <header>
          <p className="text-xs font-bold uppercase tracking-wider text-[#008e85]">
            Properti baru
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Tambah data kos
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Lengkapi detail kos, lokasi, harga sewa, dan jumlah kamar yang ingin ditawarkan.
          </p>
        </header>
      </div>

      <PropertyForm />
    </div>
  );
}