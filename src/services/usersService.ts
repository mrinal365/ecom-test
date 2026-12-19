/** Customers and admins on the Redux store. Rules follow the backend's users module. */
import { badRequest, notFound } from '@/lib/errors';
import type { Paginated, Role, User } from '@/lib/types';
import { paginate, toUser } from '@/store/selectors';
import { userPatched } from '@/store/slices/dbSlice';
import { actor, clean, db, dispatch, nowIso } from './store';

export interface UserFilters {
  page?: number;
  limit?: number;
  /** Email or name. */
  q?: string;
  role?: Role;
  isActive?: boolean;
}

export async function listUsers(filters: UserFilters): Promise<Paginated<User>> {
  const f = clean(filters);
  const q = f.q?.trim().toLowerCase();
  const rows = db()
    .users.filter(
      (u) =>
        (!q || u.email.toLowerCase().includes(q) || u.name.toLowerCase().includes(q)) &&
        (!f.role || u.role === f.role) &&
        (f.isActive === undefined || u.isActive === f.isActive),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(toUser);
  return paginate(rows, f.page, f.limit);
}

export async function getUser(id: string): Promise<User> {
  const u = db().users.find((x) => x.id === id);
  if (!u) throw notFound('User', 'USER_NOT_FOUND');
  return toUser(u);
}

/** Change role and/or block/unblock. An admin cannot demote or block their own account. */
export async function updateUser(id: string, input: { role?: Role; isActive?: boolean }): Promise<User> {
  const me = actor();
  if (me?.id === id && (input.role === 'customer' || input.isActive === false)) {
    throw badRequest('You cannot demote or deactivate your own account', 'SELF_MODIFICATION');
  }
  if (!db().users.some((u) => u.id === id)) throw notFound('User', 'USER_NOT_FOUND');
  dispatch(userPatched({ id, changes: { ...input, updatedAt: nowIso() } }));
  return getUser(id);
}
