/**
 * Keeps the Redux data across page reloads. There is no backend: the `db`
 * slice is saved to localStorage after every change and read back on load.
 * The first visit (or "Reset demo data") starts from the ce_user_fe seed.
 */
import { buildSeed } from '@/data/seed';
import type { DbState } from './slices/dbSlice';

const DB_KEY = 'ce_redux_admin.db.v1';
const SESSION_KEY = 'ce_redux_admin.session.v1';

const hasStorage = () => typeof window !== 'undefined' && !!window.localStorage;

export function loadDb(): DbState {
  if (hasStorage()) {
    try {
      const raw = window.localStorage.getItem(DB_KEY);
      if (raw) return JSON.parse(raw) as DbState;
    } catch {
      /* unreadable: fall back to the seed */
    }
  }
  return buildSeed();
}

export function saveDb(db: DbState) {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    /* storage full or blocked: the session keeps working in memory */
  }
}

/** The signed-in admin's user id, so a reload keeps the admin signed in. */
export const session = {
  get(): string | null {
    return hasStorage() ? window.localStorage.getItem(SESSION_KEY) : null;
  },
  set(userId: string) {
    if (hasStorage()) window.localStorage.setItem(SESSION_KEY, userId);
  },
  clear() {
    if (hasStorage()) window.localStorage.removeItem(SESSION_KEY);
  },
};
