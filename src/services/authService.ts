/**
 * Sign-in without a backend. The dashboard has one admin login
 * (aman@google.com / aman123, see data/seed.ts); the signed-in user id is kept
 * in localStorage so a reload keeps the session.
 */
import { buildSeed, ADMIN_CREDENTIALS } from '@/data/seed';
import { DomainError, validator } from '@/lib/errors';
import type { User } from '@/lib/types';
import { session } from '@/store/persist';
import { toUser } from '@/store/selectors';
import { dbLoaded, userSignedIn } from '@/store/slices/dbSlice';
import { db, dispatch, nowIso } from './store';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function loginApi(email: string, password: string): Promise<{ user: User }> {
  const v = validator();
  v.check(EMAIL_RE.test(email.trim()), 'email', 'Enter a valid email address');
  v.check(password.length > 0, 'password', 'Enter your password');
  v.done();

  const user = db().users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  const matches = user?.email === ADMIN_CREDENTIALS.email && password === ADMIN_CREDENTIALS.password;
  if (!user || !matches) throw new DomainError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  if (!user.isActive) throw new DomainError(403, 'ACCOUNT_DISABLED', 'This account has been disabled');

  dispatch(userSignedIn({ id: user.id, at: nowIso() }));
  session.set(user.id);
  return { user: toUser(db().users.find((u) => u.id === user.id)!) };
}

/** The saved session's user, if it is still an active admin. */
export async function restoreSessionApi(): Promise<{ user: User }> {
  const id = session.get();
  const user = id ? db().users.find((u) => u.id === id) : undefined;
  if (!user || !user.isActive || user.role !== 'admin') {
    session.clear();
    throw new DomainError(401, 'NO_SESSION', 'Not signed in');
  }
  return { user: toUser(user) };
}

export async function logoutApi(): Promise<void> {
  session.clear();
}

/** Put every table back to the ce_user_fe seed (the admin stays signed in). */
export function resetDemoData() {
  dispatch(dbLoaded(buildSeed()));
}
