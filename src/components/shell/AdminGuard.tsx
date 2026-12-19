'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useHydrated } from '@/hooks/useHydrated';
import { useAppSelector } from '@/store/hooks';

/**
 * Gate for every dashboard route: only a signed-in admin (restored from the
 * saved session, see AuthProvider) gets past it; everyone else goes to /login.
 */
export function AdminGuard({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const storeStatus = useAppSelector((s) => s.auth.status);
  const status = hydrated ? storeStatus : 'checking';
  const router = useRouter();

  useEffect(() => {
    if (status === 'signedOut') {
      // Read the URL here rather than with usePathname: only this handler needs it.
      const here = window.location.pathname + window.location.search;
      const next = here && here !== '/' ? `?next=${encodeURIComponent(here)}` : '';
      router.replace(`/login${next}`);
    }
  }, [status, router]);

  if (status !== 'signedIn') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-brand" role="status">
        <Loader2 className="w-6 h-6 animate-spin" aria-hidden />
        <span className="sr-only">Loading the dashboard</span>
      </div>
    );
  }

  return <>{children}</>;
}
