'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Building2, ClipboardList, UsersRound, Settings } from 'lucide-react';

const ADMIN_KOS_MENUS = [
  { label: 'Dashboard', href: '/dashboard/pemilik', icon: Home },
  {
    label: 'Properti',
    href: '/dashboard/pemilik/properti',
    icon: Building2,
  },
  {
    label: 'Kelola Pesanan',
    href: '/dashboard/pemilik/pesanan',
    icon: ClipboardList,
  },
  { label: 'Kelola Penghuni', href: '/dashboard/pemilik/penghuni', icon: UsersRound },
  { label: 'Akun dan Profil', href: '/dashboard/pemilik/profil', icon: Settings },
];

export default function AdminKosNav() {
  const pathname = usePathname();

  return (
    <nav className="space-y-1.5">
      {ADMIN_KOS_MENUS.map((item) => {
        const Icon = item.icon;
        const isPropertyRoute = item.href === '/dashboard/pemilik/properti' && (
          pathname?.startsWith('/dashboard/pemilik/properti') ||
          pathname?.startsWith('/dashboard/pemilik/tambah-kos') ||
          /\/dashboard\/pemilik\/[^/]+\/edit$/.test(pathname || '')
        );
        const isActive = item.href === '/dashboard/pemilik'
          ? pathname === item.href
          : isPropertyRoute || pathname?.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? 'page' : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
              isActive
                ? 'bg-[#167c53] text-white font-bold shadow-sm ring-1 ring-white/10'
                : 'text-white/75 hover:bg-white/10 hover:text-white font-medium'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0 text-white" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}