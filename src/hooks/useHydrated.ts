'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * False on the server and during hydration, true afterwards.
 *
 * The session is restored in the browser, and that can finish before a
 * streamed segment hydrates. Anything that renders from auth state reads this
 * first, so its first client render matches the server HTML.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
