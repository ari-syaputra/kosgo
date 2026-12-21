import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import {
    LogOut,
    Bell,
    ChevronDown,
    User,
    Settings,
    Menu,
    X,
} from 'lucide-react';
import { auth, signOut } from '@/lib/auth';
import prisma from '@/lib/prisma';
import AdminKosNav from '@/components/pemilik/AdminKosNav';

export default async function PemilikLayout({ children }) {
    const session = await auth();

    if (!session?.user?.id) {
        redirect('/login');
    }

    const isOwner =
        session.user.role === 'ADMIN_KOS' || session.user.role === 'PEMILIK';

    if (!isOwner) {
        redirect('/dashboard/pengguna');
    }

    const ownerProfile = await prisma.ownerProfile.findUnique({
        where: { userId: session.user.id },
        select: { verificationStatus: true },
    });

    const verificationStatus = ownerProfile?.verificationStatus || 'PENDING';
    const initial = session.user.name
        ? session.user.name.charAt(0).toUpperCase()
        : null;

    return (
        <div
            id="pemilik-shell"
            className="fixed inset-0 flex overflow-hidden bg-[#f4f7f5] text-slate-900"
        >
            {/* Sidebar Desktop (Laptop & PC) */}
            <aside className="hidden lg:flex w-56 h-full shrink-0 overflow-hidden bg-[#123b2d] text-white flex-col justify-between p-4 shadow-md">
                <div className="space-y-6">
                    <div className="border-b border-white/15 pb-4">
                        <Link
                            href="/dashboard/pemilik"
                            className="flex items-center gap-2.5"
                        >
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white p-1 shadow-xs">
                                <Image
                                    src="/images/logo.png"
                                    alt="Logo KosGo"
                                    width={36}
                                    height={36}
                                    className="h-full w-full object-contain"
                                    priority
                                />
                            </div>
                            <span className="text-xl font-extrabold tracking-tight text-white">
                                Kos<span className="text-[#10b981]">Go</span>
                            </span>
                        </Link>
                    </div>

                    <AdminKosNav />
                </div>

                <form
                    action={async () => {
                        'use server';
                        await signOut({ redirectTo: '/login' });
                    }}
                >
                    <button
                        type="submit"
                        className="w-full mt-6 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold bg-black/20 hover:bg-red-600 text-white border border-white/15 hover:border-red-600 transition cursor-pointer"
                    >
                        <LogOut className="w-4 h-4" />
                        <span>Keluar</span>
                    </button>
                </form>
            </aside>

            {/* Area Kanan: Top Navbar + Konten Utama */}
            <div className="flex-1 min-w-0 h-full overflow-y-auto flex flex-col">
                <header className="sticky top-0 z-30 h-14 sm:h-16 shrink-0 bg-white/95 backdrop-blur border-b border-slate-200 px-3 sm:px-6 flex items-center justify-between gap-2">
                    {/* Tombol Buka Menu di Mobile & Tablet */}
                    <div className="flex items-center gap-2.5 lg:hidden">
                        <a
                            href="#mobile-sidebar"
                            aria-label="Buka menu navigasi"
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
                        >
                            <Menu className="h-5 w-5" />
                        </a>
                        <Link href="/dashboard/pemilik" className="flex items-center gap-2">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 p-1">
                                <Image
                                    src="/images/logo.png"
                                    alt="Logo KosGo"
                                    width={28}
                                    height={28}
                                    className="h-full w-full object-contain"
                                    priority
                                />
                            </div>
                            <span className="text-base font-extrabold tracking-tight text-slate-900">
                                Kos<span className="text-[#059669]">Go</span>
                            </span>
                        </Link>
                    </div>

                    <div className="hidden lg:block" />

                    {/* Notifikasi & Profil di Kanan */}
                    <div className="flex items-center gap-2 sm:gap-3 ml-auto">
                        <details className="relative">
                            <summary className="list-none flex h-9 w-9 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 cursor-pointer relative">
                                <Bell className="w-5 h-5" />
                                {verificationStatus === 'PENDING' && (
                                    <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-emerald-600 ring-2 ring-white" />
                                )}
                            </summary>
                            <div className="absolute right-0 mt-2 w-64 sm:w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-lg z-40">
                                <p className="text-xs font-bold text-slate-900">Notifikasi</p>
                                <p className="mt-1.5 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
                                    Status aktivasi akun:{' '}
                                    <span className="font-bold text-emerald-700">
                                        {verificationStatus}
                                    </span>
                                </p>
                            </div>
                        </details>

                        <div className="h-6 w-px bg-slate-200" />

                        <details className="relative">
                            <summary className="list-none flex items-center gap-1.5 sm:gap-2 rounded-full py-1 pl-1 pr-1.5 sm:pr-2 hover:bg-slate-100 cursor-pointer">
                                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">
                                    {initial || <User className="w-4 h-4" />}
                                </span>
                                <ChevronDown className="w-4 h-4 text-slate-500" />
                            </summary>

                            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-lg z-40">
                                <div className="px-3 py-2 mb-1 rounded-lg bg-slate-50 border border-slate-100">
                                    <p className="text-xs font-bold text-slate-900 truncate">
                                        {session.user.name || 'Admin Kos'}
                                    </p>
                                    <p className="text-[11px] text-slate-500 truncate">
                                        {session.user.email}
                                    </p>
                                </div>

                                <Link
                                    href="/dashboard/pemilik/profil"
                                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                >
                                    <Settings className="w-4 h-4 text-slate-500" />
                                    <span>Akun &amp; Profil Kos</span>
                                </Link>

                                <div className="my-1 border-t border-slate-100" />

                                <form
                                    action={async () => {
                                        'use server';
                                        await signOut({ redirectTo: '/login' });
                                    }}
                                >
                                    <button
                                        type="submit"
                                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                                    >
                                        <LogOut className="w-4 h-4 text-red-500" />
                                        <span>Keluar</span>
                                    </button>
                                </form>
                            </div>
                        </details>
                    </div>
                </header>

                <main className="flex-1 p-3.5 sm:p-5 lg:px-7 lg:py-5">
                    {children}
                </main>
            </div>

            {/* Overlay Drawer Mobile & Tablet */}
            <div
                id="mobile-sidebar"
                className="fixed inset-0 z-50 hidden target:flex lg:target:hidden"
            >
                <a
                    href="#"
                    aria-label="Tutup menu navigasi"
                    className="fixed inset-0 bg-slate-950/50"
                />
                        <aside className="relative z-10 w-72 max-w-[82vw] h-full overflow-y-auto bg-[#123b2d] text-white flex flex-col justify-between p-4 shadow-xl">
                    <div className="space-y-6">
                        <div className="flex items-center justify-between border-b border-white/15 pb-4">
                            <Link
                                href="/dashboard/pemilik"
                                className="flex items-center gap-2.5"
                            >
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-xs">
                                    <Image
                                        src="/images/logo.png"
                                        alt="Logo KosGo"
                                        width={36}
                                        height={36}
                                        className="h-full w-full object-contain"
                                        priority
                                    />
                                </div>
                                <span className="text-xl font-extrabold tracking-tight text-white">
                                    Kos<span className="text-[#10b981]">Go</span>
                                </span>
                            </Link>

                            <a
                                href="#"
                                aria-label="Tutup menu"
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white"
                            >
                                <X className="h-5 w-5" />
                            </a>
                        </div>

                        <AdminKosNav />
                    </div>

                    <form
                        action={async () => {
                            'use server';
                            await signOut({ redirectTo: '/login' });
                        }}
                    >
                        <button
                            type="submit"
                            className="w-full mt-6 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold bg-black/20 hover:bg-red-600 text-white border border-white/15 hover:border-red-600 transition cursor-pointer"
                        >
                            <LogOut className="w-4 h-4" />
                            <span>Keluar</span>
                        </button>
                    </form>
                </aside>
            </div>

        </div>
    );
}