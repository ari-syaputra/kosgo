'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import LocationRefreshButton from '@/components/LocationRefreshButton';
import {
  ChevronDown,
  User,
  CalendarCheck,
  LogOut,
  Home,
  Search,
  Menu,
  X,
  Building2,
} from 'lucide-react';

export default function PenggunaNavbar({ user: initialUser }) {
  const { data: session } = useSession();
  const pathname = usePathname();

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeHash, setActiveHash] = useState('');
  const dropdownRef = useRef(null);

  const user = initialUser || session?.user;
  const displayName = user?.name || 'Pengguna KosGo';
  const displayEmail = user?.email || '';
  const displayPhone = user?.phone || '';

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    const syncHash = () => setActiveHash(window.location.hash);
    syncHash();
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('hashchange', syncHash);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('hashchange', syncHash);
    };
  }, []);

  const handleLogout = async () => {
    setIsDropdownOpen(false);
    await signOut({ redirect: false });
    window.location.href = '/';
  };

  const navLinks = [
    { href: '/dashboard/pengguna', label: 'Beranda', icon: Home },
    { href: '/dashboard/pengguna#hasil-pencarian-kos', label: 'Cari Kos', icon: Search },
    { href: '/dashboard/pengguna/booking', label: 'Pesanan Saya', icon: CalendarCheck },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-4">
        <Link href="/dashboard/pengguna" className="flex items-center gap-2.5 shrink-0">
          <img
            src="/images/logo.png"
            alt="KosGo Logo"
            className="h-9 sm:h-10 w-auto object-contain"
          />
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const isSearchLink = item.href.includes('#');
            const isActive = isSearchLink
              ? pathname === '/dashboard/pengguna' && activeHash === '#hasil-pencarian-kos'
              : item.href === '/dashboard/pengguna'
                ? pathname === item.href && !activeHash
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#e7f4ec] text-[#17613f]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <LocationRefreshButton compact />
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              aria-expanded={isDropdownOpen}
              className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-2xl border border-slate-200 hover:border-emerald-300 bg-white hover:bg-slate-50/80 transition-all cursor-pointer"
            >
              {user?.image ? (
                <img
                  src={user.image}
                  alt={displayName}
                  className="w-8 h-8 rounded-xl object-cover border border-slate-200"
                />
              ) : (
                <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  {initials || 'U'}
                </div>
              )}

              <div className="hidden sm:block text-left max-w-36">
                <p className="text-xs font-bold text-slate-800 truncate">
                  {displayName}
                </p>
                <p className="text-[11px] text-slate-400 truncate">Pencari Kos</p>
              </div>

              <ChevronDown
                className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                  isDropdownOpen ? 'rotate-180 text-emerald-600' : ''
                }`}
              />
            </button>

            {isDropdownOpen && (
              <div className="absolute right-0 mt-2.5 w-64 rounded-2xl bg-white border border-slate-200/90 shadow-xl shadow-slate-900/10 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="px-4 py-3 border-b border-slate-100">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {displayName}
                  </p>
                  {displayEmail && (
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      {displayEmail}
                    </p>
                  )}
                  {displayPhone && (
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {displayPhone}
                    </p>
                  )}
                </div>

                <div className="py-1.5 px-2 space-y-0.5">
                  <Link
                    href="/daftar-kost"
                    onClick={() => setIsDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                  >
                    <Building2 className="w-4 h-4 text-emerald-600" />
                    <span>Daftarkan Kost</span>
                  </Link>
                  <Link
                    href="/dashboard/pengguna/profil"
                    onClick={() => setIsDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                  >
                    <User className="w-4 h-4 text-slate-400" />
                    <span>Profil Saya</span>
                  </Link>
                </div>

                <div className="pt-1.5 mt-1 border-t border-slate-100 px-2">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar (Logout)</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-label="Buka menu navigasi"
            className="md:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 py-3 space-y-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const isSearchLink = item.href.includes('#');
            const isActive = isSearchLink
              ? pathname === '/dashboard/pengguna' && activeHash === '#hasil-pencarian-kos'
              : item.href === '/dashboard/pengguna'
                ? pathname === item.href && !activeHash
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold ${isActive ? 'bg-[#e7f4ec] text-[#17613f]' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'}`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}