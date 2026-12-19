'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppSelector } from '@/store/hooks';

export interface ApiState<T> {
  /** The latest result. Kept while a newer request loads, so lists do not flash empty. */
  data: T | undefined;
  /** The error of the current request, if it failed. */
  error: unknown;
  isLoading: boolean;
  /** Re-run the request with the same inputs (after a mutation, or "Try again"). */
  reload: () => void;
  /** Replace the data locally, e.g. with the object a mutation returned. */
  setData: (next: T | ((prev: T | undefined) => T)) => void;
}

interface Settled<T> {
  /** Which request this result belongs to: `${key}#${nonce}`. */
  for: string | null;
  data: T | undefined;
  error: unknown;
}

/**
 * Run `fetcher` whenever `key` changes, and again whenever the Redux data
 * changes, so every screen reading a record shows its latest state.
 * Responses that arrive after a newer request started are dropped, so fast filter changes never show stale rows.
 * Pass `key = null` to skip the request.
 */
export function useApi<T>(key: string | null, fetcher: () => Promise<T>): ApiState<T> {
  const [nonce, setNonce] = useState(0);
  const [settled, setSettled] = useState<Settled<T>>({ for: null, data: undefined, error: null });
  const fetcherRef = useRef(fetcher);

  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const requestId = key === null ? null : `${key}#${nonce}`;
  // The data tables in Redux: a new reference means something was written.
  const data = useAppSelector((s) => s.db);

  useEffect(() => {
    if (requestId === null) return;
    let current = true;
    fetcherRef
      .current()
      .then((data) => {
        if (current) setSettled({ for: requestId, data, error: null });
      })
      .catch((error) => {
        if (current) setSettled((s) => ({ for: requestId, data: s.data, error }));
      });
    return () => {
      current = false;
    };
  }, [requestId, data]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  const setData = useCallback(
    (next: T | ((prev: T | undefined) => T)) =>
      setSettled((s) => ({ ...s, data: typeof next === 'function' ? (next as (p: T | undefined) => T)(s.data) : next })),
    [],
  );

  const isCurrent = settled.for === requestId;
  return {
    data: settled.data,
    error: isCurrent ? settled.error : null,
    isLoading: requestId !== null && !isCurrent,
    reload,
    setData,
  };
}
