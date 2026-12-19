/**
 * What every service needs: read the Redux data, dispatch changes, know who
 * is acting, and make ids and timestamps (kept out of the reducers so they stay pure).
 *
 * Services are async to keep the screens' loading and error handling unchanged.
 */
import { store } from '@/store';
import type { DbState } from '@/store/slices/dbSlice';
import type { Role } from '@/lib/types';

export const db = (): DbState => store.getState().db;
export const dispatch = store.dispatch;

export const nowIso = () => new Date().toISOString();

export function newId(prefix: string) {
  const rand = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${rand}`;
}

/** The signed-in admin, recorded on history rows and tracking events. */
export function actor(): { id: string; name: string; role: Role } | null {
  const u = store.getState().auth.user;
  return u ? { id: u.id, name: u.name, role: u.role } : null;
}

const isBlank = (v: unknown) => v === undefined || v === null || v === '';

/** Drop filters the admin did not set. */
export function clean<T extends object>(filters: T): Partial<T> {
  return Object.fromEntries(Object.entries(filters).filter(([, v]) => !isBlank(v))) as Partial<T>;
}

/** http(s) URL or a site path such as /images/x.jpeg (the catalog's images are local). */
export const isImageUrl = (s: string) => {
  if (s.startsWith('/') && !s.startsWith('//')) return true;
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

export const isHttpUrl = (s: string) => {
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

export const isIsoDate = (s: string) => !Number.isNaN(Date.parse(s));
