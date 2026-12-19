'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { toast } from 'react-toastify';
import { BadgeCheck, Package, ShieldCheck, ShieldOff, UserCheck, UserX, Users } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { FilterSelect } from '@/components/ui/Field';
import { ConfirmDialog } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { SearchFilter } from '@/components/ui/SearchFilter';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { useApi } from '@/hooks/useApi';
import { useQueryParams } from '@/hooks/useQueryParams';
import { date, initials, timeAgo } from '@/lib/format';
import type { Role, User } from '@/lib/types';
import { errorMessage } from '@/lib/errors';
import { listUsers, updateUser } from '@/services/usersService';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { userUpdated } from '@/store/slices/authSlice';

const DEFAULTS = { q: '', role: '', active: '', page: '1' };

type PendingAction = { user: User; change: { role?: Role; isActive?: boolean } };

function actionCopy({ user, change }: PendingAction) {
  if (change.isActive === false)
    return {
      title: `Block ${user.name}?`,
      confirm: 'Block account',
      body: 'They are signed out of every device now and cannot sign in again until unblocked. Their orders are kept.',
      tone: 'danger' as const,
    };
  if (change.isActive === true)
    return { title: `Unblock ${user.name}?`, confirm: 'Unblock', body: 'They can sign in and shop again.', tone: 'primary' as const };
  if (change.role === 'admin')
    return {
      title: `Make ${user.name} an admin?`,
      confirm: 'Grant admin',
      body: 'Admins can see every order and customer, change the catalog and grant admin to others. Only do this for people who run the store.',
      tone: 'danger' as const,
    };
  return { title: `Remove admin from ${user.name}?`, confirm: 'Remove admin', body: 'They become a regular customer and lose access to this dashboard.', tone: 'danger' as const };
}

export function CustomersClient() {
  const dispatch = useAppDispatch();
  const me = useAppSelector((s) => s.auth.user);
  const [filters, setFilters] = useQueryParams(DEFAULTS);

  const { data, error, isLoading, reload, setData } = useApi(JSON.stringify(filters), () =>
    listUsers({
      q: filters.q || undefined,
      role: (filters.role || undefined) as Role | undefined,
      isActive: filters.active === 'true' ? true : filters.active === 'false' ? false : undefined,
      page: Number(filters.page) || 1,
      limit: 20,
    }),
  );
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [busy, setBusy] = useState(false);

  const apply = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      const updated = await updateUser(pending.user.id, pending.change);
      setData((prev) => ({ ...prev!, data: prev!.data.map((u) => (u.id === updated.id ? updated : u)) }));
      dispatch(userUpdated(updated));
      toast.success(`${updated.name} updated`);
      setPending(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const hasFilters = Boolean(filters.q || filters.role || filters.active);
  const copy = pending ? actionCopy(pending) : null;

  return (
    <>
      <PageHeader title="Customers" subtitle="Everyone with an account, including admins. Block abusive accounts or grant admin access." />

      <Card>
        <div className="flex flex-wrap items-center gap-3 px-5 sm:px-6 py-4 border-b border-line">
          <SearchFilter
            key={filters.q}
            id="users-q"
            label="Search customers"
            value={filters.q}
            placeholder="Name or email"
            onSearch={(q) => setFilters({ q })}
          />
          <FilterSelect aria-label="Role" value={filters.role} onChange={(e) => setFilters({ role: e.target.value })}>
            <option value="">All roles</option>
            <option value="customer">Customers</option>
            <option value="admin">Admins</option>
          </FilterSelect>
          <FilterSelect aria-label="Account state" value={filters.active} onChange={(e) => setFilters({ active: e.target.value })}>
            <option value="">Active and blocked</option>
            <option value="true">Active only</option>
            <option value="false">Blocked only</option>
          </FilterSelect>
        </div>

        {error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !data ? (
          <TableSkeleton cols={5} />
        ) : data.data.length === 0 ? (
          <EmptyState icon={<Users className="w-5 h-5" />} title={hasFilters ? 'Nobody matches' : 'No accounts yet'} body={hasFilters ? 'Try a different search or filter.' : undefined} />
        ) : (
          <>
            <div className={`overflow-x-auto transition-opacity ${isLoading ? 'opacity-60' : ''}`}>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-medium text-subtle border-b border-line">
                    <th className="px-5 sm:px-6 py-3 font-medium">Person</th>
                    <th className="px-3 py-3 font-medium">Sign-in</th>
                    <th className="px-3 py-3 font-medium">Role</th>
                    <th className="px-3 py-3 font-medium">Joined</th>
                    <th className="px-3 py-3 font-medium">Last seen</th>
                    <th className="px-5 sm:px-6 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.data.map((u) => {
                    const isMe = u.id === me?.id;
                    return (
                      <tr key={u.id} className={`hover:bg-canvas ${u.isActive ? '' : 'bg-canvas'}`}>
                        <td className="px-5 sm:px-6 py-3">
                          <div className="flex items-center gap-3">
                            {u.avatarUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={u.avatarUrl} alt="" referrerPolicy="no-referrer" className="w-8 h-8 rounded-full object-cover bg-line-soft shrink-0" />
                            ) : (
                              <span className="w-8 h-8 rounded-full bg-line-soft text-muted text-xs font-medium flex items-center justify-center shrink-0">
                                {initials(u.name)}
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 font-semibold text-ink">
                                <span className="truncate">{u.name}</span>
                                {isMe && <span className="text-[11px] font-semibold text-subtle">(you)</span>}
                                {!u.isActive && <Badge tone={'bad'}>Blocked</Badge>}
                              </div>
                              <div className="text-xs text-subtle truncate flex items-center gap-1">
                                {u.email}
                                {u.emailVerified && (
                                  <span title="Email verified">
                                    <BadgeCheck className="w-3.5 h-3.5 text-subtle" aria-label="Email verified" />
                                  </span>
                                )}
                              </div>
                              {u.phone && <div className="text-xs text-subtle">{u.phone}</div>}
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex flex-wrap gap-1">
                            {u.authProviders.map((p) => (
                              <Badge key={p} tone={'neutral'}>
                                {p === 'google' ? 'Google' : 'Password'}
                              </Badge>
                            ))}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <Badge tone={u.role === 'admin' ? 'progress' : 'good'}>{u.role === 'admin' ? 'Admin' : 'Customer'}</Badge>
                        </td>
                        <td className="px-3 py-3 text-xs text-muted whitespace-nowrap">{date(u.createdAt)}</td>
                        <td className="px-3 py-3 text-xs text-muted whitespace-nowrap">{u.lastLoginAt ? timeAgo(u.lastLoginAt) : 'Never'}</td>
                        <td className="px-5 sm:px-6 py-3">
                          <div className="flex justify-end gap-1">
                            <Link
                              href={`/orders?q=${encodeURIComponent(u.email)}`}
                              title="Orders"
                              aria-label={`Orders from ${u.name}`}
                              className="p-2 rounded-lg text-brand hover:bg-brand-soft"
                            >
                              <Package className="w-4 h-4" />
                            </Link>
                            <button
                              type="button"
                              disabled={isMe}
                              onClick={() => setPending({ user: u, change: { role: u.role === 'admin' ? 'customer' : 'admin' } })}
                              title={isMe ? 'You cannot change your own role' : u.role === 'admin' ? 'Remove admin' : 'Make admin'}
                              aria-label={u.role === 'admin' ? `Remove admin from ${u.name}` : `Make ${u.name} an admin`}
                              className="p-2 rounded-lg text-brand hover:bg-brand-soft cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                            >
                              {u.role === 'admin' ? <ShieldOff className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
                            </button>
                            <button
                              type="button"
                              disabled={isMe}
                              onClick={() => setPending({ user: u, change: { isActive: !u.isActive } })}
                              title={isMe ? 'You cannot block yourself' : u.isActive ? 'Block' : 'Unblock'}
                              aria-label={u.isActive ? `Block ${u.name}` : `Unblock ${u.name}`}
                              className={`p-2 rounded-lg cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent ${
                                u.isActive ? 'text-danger hover:bg-danger-soft' : 'text-emerald-700 hover:bg-emerald-50'
                              }`}
                            >
                              {u.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination meta={data.meta} onPage={(p) => setFilters({ page: String(p) })} noun="people" />
          </>
        )}
      </Card>

      <ConfirmDialog
        open={pending !== null}
        onClose={() => setPending(null)}
        onConfirm={apply}
        isLoading={busy}
        title={copy?.title ?? ''}
        confirmLabel={copy?.confirm}
        tone={copy?.tone}
        body={copy?.body}
      />
    </>
  );
}
