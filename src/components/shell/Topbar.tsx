'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { ChevronDown, LogOut, Menu, RotateCcw } from 'lucide-react';
import { initials } from '@/lib/format';
import { logoutApi, resetDemoData } from '@/services/authService';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { signedOut } from '@/store/slices/authSlice';
import { openSidebar } from '@/store/slices/uiSlice';

const SECTIONS: [prefix: string, title: string][] = [
  ['/orders', 'Orders'],
  ['/products', 'Products'],
  ['/categories', 'Categories'],
  ['/coupons', 'Coupons'],
  ['/customers', 'Customers'],
];

function sectionTitle(pathname: string) {
  const hit = SECTIONS.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  return hit ? hit[1] : 'Overview';
}

function UserMenu() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const user = useAppSelector((s) => s.auth.user);
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!user) return null;

  const handleReset = () => {
    setOpen(false);
    if (!window.confirm('Put all orders, products, coupons and customers back to the ce_user_fe starting data? Your changes will be lost.')) return;
    resetDemoData();
    toast.success('Demo data reset.');
  };

  const handleLogout = async () => {
    setSigningOut(true);
    await logoutApi();
    dispatch(signedOut());
    toast.info('Signed out.');
    router.replace('/login');
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-3 h-11 pl-1.5 pr-2.5 rounded-lg hover:bg-line-soft cursor-pointer"
      >
        <span className="w-8 h-8 rounded-full bg-ink text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
          {initials(user.name)}
        </span>
        <span className="hidden sm:block text-left leading-tight">
          <span className="block text-[14px] font-medium text-ink">{user.name}</span>
          <span className="block text-[12px] text-subtle">{user.email}</span>
        </span>
        <ChevronDown className={`w-4 h-4 text-subtle transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-full mt-2 w-60 bg-white border border-line rounded-lg shadow-lg py-1.5 z-40 animate-popIn">
          <div className="px-4 py-2.5 border-b border-line mb-1.5 sm:hidden">
            <p className="text-[14px] font-medium text-ink truncate">{user.name}</p>
            <p className="text-[12px] text-subtle truncate">{user.email}</p>
          </div>
          <button
            role="menuitem"
            type="button"
            onClick={handleReset}
            className="w-[calc(100%-12px)] flex items-center gap-3 mx-1.5 px-2.5 h-9 rounded-md text-[14px] text-muted hover:bg-line-soft hover:text-ink cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-subtle" strokeWidth={1.75} />
            Reset demo data
          </button>
          <button
            role="menuitem"
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="w-[calc(100%-12px)] flex items-center gap-3 mx-1.5 px-2.5 h-9 rounded-md text-[14px] text-muted hover:bg-danger-soft hover:text-danger cursor-pointer disabled:opacity-50"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.75} />
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      )}
    </div>
  );
}

/** Top bar: page name on the left, date and the signed-in admin on the right. Same height as the sidebar's brand row. */
export function Topbar() {
  const dispatch = useAppDispatch();
  const pathname = usePathname() ?? '/';
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-line">
      <div className="h-[63px] lg:h-[71px] px-4 sm:px-6 lg:px-8 flex items-center gap-3">
        <button
          type="button"
          onClick={() => dispatch(openSidebar())}
          aria-label="Open menu"
          className="lg:hidden p-1.5 -ml-1.5 rounded-md text-muted hover:bg-line-soft cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>
        <Link href="/" className="lg:hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/logo.png" alt="Everything Homemadee" className="h-9 w-auto" />
        </Link>

        <p className="hidden lg:block text-[18px] font-semibold tracking-tight text-ink">{sectionTitle(pathname)}</p>

        <div className="ml-auto flex items-center gap-4">
          <span className="hidden md:block text-[13px] text-subtle">{today}</span>
          <span className="hidden md:block w-px h-6 bg-line" aria-hidden />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
