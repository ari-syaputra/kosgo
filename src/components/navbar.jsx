'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import LocationRefreshButton from '@/components/LocationRefreshButton';
import {
  Menu,
  User,
  HelpCircle,
  LogIn,
  UserPlus,
  Building2,
  LayoutDashboard,
  LogOut,
} from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const dropdownRef = useRef(null);
  const isOwner = ['PEMILIK', 'ADMIN_KOS'].includes(session?.user?.role);
  const dashboardHref = isOwner ? '/dashboard/pemilik' : '/dashboard/pengguna';
  const navLinks = [
    { label: 'Beranda', href: '/', compact: true },
    { label: 'Cari Kost', href: '/#pilihan-unit', compact: false },
    { label: 'Fasilitas', href: '/#fasilitas', compact: false },
    { label: 'Lokasi', href: '/#lokasi', compact: false },
    { label: 'Cara Pesan', href: '/#cara-pesan', compact: false },
  ];

  const hiddenRoutes = [
    '/pemilik-daftar',
    '/pemilik-daftar/login',
    '/daftarPemilik',
    '/daftar-kost',
    '/login',
    '/register',
    '/lupaPassword',
    '/lupa-password',
  ];

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (hiddenRoutes.includes(pathname) || pathname?.startsWith('/dashboard')) {
    return null;
  }

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4">
      <div
        className={`mx-auto flex max-w-7xl items-center justify-between gap-2 rounded-full transition-all duration-500 ease-out ${
          isScrolled
            ? 'border border-emerald-100/80 bg-white/95 p-1.5 shadow-lg shadow-emerald-950/10 backdrop-blur-md sm:p-2'
            : 'border border-transparent bg-transparent p-0 shadow-none'
        }`}
      >
        <Link
          href="/"
          className={`flex shrink-0 items-center gap-2.5 transition-colors duration-300 ${
            isScrolled ? 'text-slate-800' : 'text-white'
          }`}
        >
          <div className="relative flex h-11 w-11 items-center justify-center">
            <Image
              src="/images/logo.png"
              alt="Logo KosGo"
              fill
              className="object-contain"
              priority
            />
          </div>
          <span className="text-2xl font-bold tracking-tight">
            Kos<span className="text-emerald-500">Go</span>
          </span>
        </Link>

        <div className="flex min-w-0 items-center">
          <nav
            aria-label="Navigasi utama"
            aria-hidden={!isScrolled}
            className={`flex min-w-0 items-center gap-1 overflow-hidden whitespace-nowrap transition-[max-width,opacity,margin] duration-500 ease-out ${
              isScrolled ? 'mr-1 max-w-3xl opacity-100 sm:mr-2' : 'pointer-events-none mr-0 max-w-0 opacity-0'
            }`}
          >
            {navLinks.map(({ label, href, compact }) => (
              <Link
                key={label}
                href={href}
                tabIndex={isScrolled ? 0 : -1}
                className={`rounded-full px-2 py-2 text-[11px] font-semibold transition-colors hover:bg-emerald-50 hover:text-emerald-700 sm:px-3 sm:text-sm ${
                  compact ? 'hidden sm:inline-flex' : label === 'Cari Kost' ? 'inline-flex' : 'hidden lg:inline-flex'
                } ${isScrolled ? 'text-slate-700' : 'text-transparent'}`}
              >
                {label}
              </Link>
            ))}
          </nav>

          {pathname === '/' && <LocationRefreshButton compact />}

          {status === 'authenticated' && (
            <Link
              href={isOwner ? '/dashboard/pemilik' : '/daftar-kost'}
              className="mr-1 hidden items-center gap-2 rounded-full bg-emerald-500 px-3 py-2 text-xs font-bold text-white shadow-lg shadow-emerald-950/15 transition hover:bg-emerald-600 sm:mr-2 sm:inline-flex sm:px-4 sm:text-sm"
            >
              <Building2 className="h-4 w-4" />
              {isOwner ? 'Kelola Kost' : 'Daftarkan Kost'}
            </Link>
          )}

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              className="flex cursor-pointer items-center gap-3 rounded-full border border-slate-200 bg-white py-1.5 pl-3.5 pr-1.5 text-slate-700 shadow-md transition-all hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
              aria-label="Menu pengguna"
              aria-expanded={isMenuOpen}
            >
              <Menu className="h-5 w-5 stroke-[2.5] text-slate-800" />
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-600 text-white">
                <User className="h-5 w-5 fill-white text-slate-600" />
              </div>
            </button>

            {isMenuOpen && (
              <div className="absolute right-0 z-50 mt-3 w-64 rounded-2xl border border-slate-100 bg-white p-2 text-slate-800 shadow-2xl transition-all animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="flex flex-col gap-1">
                  {status === 'authenticated' ? (
                    <>
                      <div className="px-4 py-3">
                        <p className="text-xs text-slate-400">Masuk sebagai</p>
                        <p className="truncate text-sm font-bold text-slate-800">{session.user.name}</p>
                      </div>
                      <Link
                        href={dashboardHref}
                        onClick={() => setIsMenuOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100"
                      >
                        <LayoutDashboard className="h-4 w-4 text-emerald-600" />
                        <span>Dashboard Saya</span>
                      </Link>
                      {!isOwner && (
                        <Link
                          href="/daftar-kost"
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100"
                        >
                          <Building2 className="h-4 w-4 text-emerald-600" />
                          <span>Daftarkan Kost</span>
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => signOut({ callbackUrl: '/' })}
                        className="flex w-full items-center gap-2 rounded-xl px-4 py-3 text-left text-sm font-semibold text-red-600 transition-colors hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>Keluar</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/register"
                        onClick={() => setIsMenuOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100"
                      >
                        <UserPlus className="h-4 w-4 text-slate-500" />
                        <span>Daftar</span>
                      </Link>
                      <Link
                        href="/login"
                        onClick={() => setIsMenuOpen(false)}
                        className="flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-600"
                      >
                        <LogIn className="h-4 w-4" />
                        <span>Masuk</span>
                      </Link>
                    </>
                  )}

                  <div className="my-1 border-t border-slate-100" />

                  <Link
                    href="/bantuan"
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100"
                  >
                    <HelpCircle className="h-4 w-4 text-slate-500" />
                    <span>Bantuan</span>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}