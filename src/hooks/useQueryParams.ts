'use client';

import { useCallback, useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

/**
 * List filters kept in the URL, so a filtered view can be refreshed, bookmarked
 * or shared ("all paid orders, page 2"). Values equal to their default are left
 * out of the URL. Changing any filter except `page` goes back to page 1.
 *
 * `defaults` must be a module-level constant (stable identity).
 * Uses useSearchParams: render the caller inside a <Suspense> boundary.
 */
export function useQueryParams<T extends Record<string, string>>(defaults: T) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const values = useMemo(() => {
    const out: Record<string, string> = { ...defaults };
    for (const key of Object.keys(defaults)) {
      const v = searchParams.get(key);
      if (v !== null) out[key] = v;
    }
    return out as T;
  }, [searchParams, defaults]);

  const set = useCallback(
    (patch: Partial<T>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (value === undefined || value === '' || value === defaults[key]) next.delete(key);
        else next.set(key, value as string);
      }
      if (!('page' in patch)) next.delete('page');
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [searchParams, router, pathname, defaults],
  );

  return [values, set] as const;
}
