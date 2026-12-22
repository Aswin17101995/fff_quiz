'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from './AppProvider';

export function TopNav() {
  const pathname = usePathname();
  const { t, user, authLoading, signOut } = useApp();

  const links = [
    { href: '/', label: t.nav.play },
    { href: '/host', label: t.nav.host },
    { href: '/leaderboard', label: t.nav.leaderboard },
    { href: '/avatar', label: t.nav.avatar },
  ];

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0D1117]/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
        <Link
          href="/"
          className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
        >
          {t.brand}
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          {links.map((item) => {
            const active =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b-2 ${
                  active
                    ? 'border-[#2563EB] text-slate-900 dark:text-white'
                    : 'border-transparent hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          {authLoading ? (
            <span className="h-9 w-20 rounded-lg bg-slate-100 dark:bg-slate-800" />
          ) : user ? (
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline text-xs font-medium text-slate-600 dark:text-slate-300 max-w-[140px] truncate">
                {user.displayName}
              </span>
              <button
                type="button"
                onClick={() => void signOut()}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.nav.signOut}
              </button>
            </div>
          ) : (
            <Link
              href="/host"
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.signIn}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
