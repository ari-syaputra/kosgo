import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { Building2, CircleUserRound, Phone } from 'lucide-react';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function PemilikProfilPage({ searchParams }) {
	const session = await auth();
	if (!session?.user?.id) redirect('/login');
	if (!['ADMIN_KOS', 'PEMILIK'].includes(session.user.role)) {
		redirect('/dashboard/pengguna');
	}

	const user = await prisma.user.findUnique({
		where: { id: session.user.id },
		select: {
			id: true,
			name: true,
			email: true,
			phone: true,
			ownerProfile: { select: { businessName: true, verificationStatus: true } },
		},
	});
	if (!user) redirect('/login');

	async function updateProfile(formData) {
		'use server';
		const currentSession = await auth();
		if (!currentSession?.user?.id) redirect('/login');
		if (!['ADMIN_KOS', 'PEMILIK'].includes(currentSession.user.role)) {
			redirect('/dashboard/pengguna');
		}

		const name = String(formData.get('name') || '').trim();
		const phone = String(formData.get('phone') || '').trim();
		const businessName = String(formData.get('businessName') || '').trim();
		if (name.length < 2 || name.length > 100) redirect('/dashboard/pemilik/profil?error=name');
		if (phone && !/^\+?[0-9\s()-]{8,20}$/.test(phone)) redirect('/dashboard/pemilik/profil?error=phone');
		if (businessName.length > 191) redirect('/dashboard/pemilik/profil?error=business');

		if (phone) {
			const existing = await prisma.user.findFirst({
				where: { phone, NOT: { id: currentSession.user.id } },
				select: { id: true },
			});
			if (existing) redirect('/dashboard/pemilik/profil?error=used');
		}

		await prisma.$transaction([
			prisma.user.update({
				where: { id: currentSession.user.id },
				data: { name, phone: phone || null },
			}),
			prisma.ownerProfile.updateMany({
				where: { userId: currentSession.user.id },
				data: { businessName: businessName || null },
			}),
		]);
		revalidatePath('/dashboard/pemilik');
		revalidatePath('/dashboard/pemilik/profil');
		redirect('/dashboard/pemilik/profil?updated=1');
	}

	const params = await searchParams;
	const errors = {
		name: 'Nama minimal 2 karakter.',
		phone: 'Nomor WhatsApp tidak valid.',
		business: 'Nama usaha maksimal 191 karakter.',
		used: 'Nomor WhatsApp sudah digunakan akun lain.',
	};

	return (
		<div className="mx-auto w-full max-w-4xl space-y-6">
			<header className="border-b border-slate-200 pb-5">
				<p className="text-xs font-bold uppercase text-emerald-800">Pengaturan akun</p>
				<h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Akun &amp; Profil</h1>
				<p className="mt-1 text-sm text-slate-600">Kelola informasi pemilik dan identitas usaha kos Anda.</p>
			</header>

			<section className="max-w-2xl rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
				<div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-5">
					<span className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800"><CircleUserRound className="h-5 w-5" /></span>
					<div className="min-w-0">
						<p className="truncate text-sm font-bold text-slate-950">{user.name}</p>
						<p className="truncate text-xs text-slate-500">{user.email}</p>
					</div>
				</div>

				{params?.error && <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{errors[params.error] || 'Profil belum berhasil diperbarui.'}</p>}
				{params?.updated && <p role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Profil berhasil diperbarui.</p>}

				<form action={updateProfile} className="space-y-5">
					<label className="block text-sm font-semibold text-slate-700">
						Nama pemilik
						<input name="name" required minLength={2} maxLength={100} defaultValue={user.name} autoComplete="name" className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
					</label>
					<label className="block text-sm font-semibold text-slate-700">
						Nama usaha / properti
						<span className="relative mt-1.5 block">
							<Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
							<input name="businessName" maxLength={191} defaultValue={user.ownerProfile?.businessName || ''} className="block w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3.5 text-sm font-normal text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
						</span>
					</label>
					<label className="block text-sm font-semibold text-slate-700">
						Nomor WhatsApp
						<span className="relative mt-1.5 block">
							<Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
							<input name="phone" type="tel" inputMode="tel" maxLength={20} defaultValue={user.phone || ''} autoComplete="tel" placeholder="Contoh: 081234567890" className="block w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3.5 text-sm font-normal text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
						</span>
					</label>
					<div className="flex justify-end border-t border-slate-100 pt-4">
						<button type="submit" className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800">Simpan perubahan</button>
					</div>
				</form>
				<p className="mt-4 text-xs text-slate-500">Status verifikasi pemilik: <span className="font-semibold text-slate-700">{user.ownerProfile?.verificationStatus || 'PENDING'}</span></p>
			</section>
		</div>
	);
}
