'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, FolderTree, LayoutDashboard, Package, ShoppingBag, TicketPercent, Users, X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { closeSidebar } from '@/store/slices/uiSlice';

const NAV = [
  {
    heading: null,
    items: [
      { href: '/', label: 'Overview', icon: LayoutDashboard },
      { href: '/orders', label: 'Orders', icon: Package },
    ],
  },
  {
    heading: 'Catalog',
    items: [
      { href: '/products', label: 'Products', icon: ShoppingBag },
      { href: '/categories', label: 'Categories', icon: FolderTree },
      { href: '/coupons', label: 'Coupons', icon: TicketPercent },
    ],
  },
  {
    heading: 'People',
    items: [{ href: '/customers', label: 'Customers', icon: Users }],
  },
];

function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

function NavList({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav className="flex-1 overflow-y-auto px-4 pt-5 pb-6" aria-label="Dashboard">
      {NAV.map((group, i) => (
        <div key={group.heading ?? i} className={i > 0 ? 'mt-8' : undefined}>
          {group.heading && <p className="px-3 mb-2 text-[13px] font-medium text-subtle">{group.heading}</p>}
          <ul className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={`relative flex items-center gap-3 px-3 h-10 rounded-lg text-[15px] transition-colors ${
                      active ? 'bg-brand-soft text-ink font-medium' : 'text-muted hover:bg-line-soft hover:text-ink'
                    }`}
                  >
                    {active && <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-accent" aria-hidden />}
                    <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-ink' : 'text-subtle'}`} strokeWidth={1.75} />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-3 px-6 h-[72px] shrink-0 border-b border-line box-border">
      {/* The logo file is a tall lock-up; show only its mark, cropped square. */}
      <span className="w-10 h-10 rounded-lg border border-line bg-white overflow-hidden shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/logo.png" alt="" className="w-full h-full object-cover object-top scale-110 select-none" />
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block text-[15px] font-semibold text-ink truncate">Everything Homemadee</span>
        <span className="block text-[13px] text-subtle mt-0.5">Store dashboard</span>
      </span>
    </Link>
  );
}

/** The user guide: the place to learn how the whole store works. */
function Footer({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  const active = isActive(pathname, '/guide');
  return (
    <div className="px-4 py-4 border-t border-line">
      <Link
        href="/guide"
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        className={`relative flex items-center gap-3 px-3 h-10 rounded-lg text-[15px] transition-colors ${
          active ? 'bg-brand-soft text-ink font-medium' : 'text-muted hover:bg-line-soft hover:text-ink'
        }`}
      >
        {active && <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-accent" aria-hidden />}
        <BookOpen className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-ink' : 'text-subtle'}`} strokeWidth={1.75} />
        User guide
      </Link>
    </div>
  );
}

export function Sidebar() {
  const pathname = usePathname() ?? '/';
  const dispatch = useAppDispatch();
  const isOpen = useAppSelector((s) => s.ui.isSidebarOpen);

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    dispatch(closeSidebar());
  }, [pathname, dispatch]);

  return (
    <>
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-72 flex-col bg-white border-r border-line z-30">
        <Brand />
        <NavList pathname={pathname} />
        <Footer pathname={pathname} />
      </aside>

      {isOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-ink/30 animate-fadeIn" onClick={() => dispatch(closeSidebar())} aria-hidden />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] flex flex-col bg-white shadow-xl animate-slideRight">
            <button
              type="button"
              onClick={() => dispatch(closeSidebar())}
              aria-label="Close menu"
              className="absolute top-4 right-3 p-1.5 rounded-md text-subtle hover:bg-line-soft cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <Brand />
            <NavList pathname={pathname} onNavigate={() => dispatch(closeSidebar())} />
            <Footer pathname={pathname} onNavigate={() => dispatch(closeSidebar())} />
          </aside>
        </div>
      )}
    </>
  );
}
