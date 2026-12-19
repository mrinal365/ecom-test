'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Package, X } from 'lucide-react';
import { OrderStatusBadge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { FilterInput, FilterSelect } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { SearchFilter } from '@/components/ui/SearchFilter';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { useApi } from '@/hooks/useApi';
import { useQueryParams } from '@/hooks/useQueryParams';
import { dateTime, money } from '@/lib/format';
import { ORDER_STATUSES, ORDER_STATUS_LABEL } from '@/lib/status';
import type { OrderStatus } from '@/lib/types';
import { listOrders, type OrderSort } from '@/services/ordersService';

const DEFAULTS = { status: '', q: '', from: '', to: '', sort: 'newest', page: '1' };

export function OrdersListClient() {
  const router = useRouter();
  const [filters, setFilters] = useQueryParams(DEFAULTS);

  const key = JSON.stringify(filters);
  const { data, error, isLoading, reload } = useApi(key, () =>
    listOrders({
      status: (filters.status || undefined) as OrderStatus | undefined,
      q: filters.q || undefined,
      from: filters.from || undefined,
      to: filters.to || undefined,
      sort: filters.sort as OrderSort,
      page: Number(filters.page) || 1,
      limit: 20,
    }),
  );

  const hasFilters = Boolean(filters.status || filters.q || filters.from || filters.to);

  return (
    <>
      <PageHeader title="Orders" subtitle="Every order across the store. Open one to fulfil it or attach courier tracking." />

      {/* Status tabs */}
      <div className="flex gap-5 overflow-x-auto border-b border-line mb-4" role="tablist" aria-label="Filter by status">
        {[{ value: '', label: 'All' }, ...ORDER_STATUSES.map((s) => ({ value: s, label: ORDER_STATUS_LABEL[s] }))].map((tab) => {
          const active = filters.status === tab.value;
          return (
            <button
              key={tab.value || 'all'}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilters({ status: tab.value })}
              className={`shrink-0 pb-2.5 -mb-px text-sm border-b-2 transition-colors cursor-pointer ${
                active ? 'border-ink text-ink font-medium' : 'border-transparent text-subtle hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <Card>
        {/* Filter row */}
        <div className="flex flex-wrap items-end gap-3 px-5 sm:px-6 py-4 border-b border-line">
          <SearchFilter
            key={filters.q}
            id="orders-q"
            label="Search orders"
            value={filters.q}
            placeholder="Order number, email or name"
            onSearch={(q) => setFilters({ q })}
          />
          <label className="text-xs font-semibold text-muted">
            <span className="block mb-1">From</span>
            <FilterInput type="date" value={filters.from} onChange={(e) => setFilters({ from: e.target.value })} />
          </label>
          <label className="text-xs font-semibold text-muted">
            <span className="block mb-1">To</span>
            <FilterInput type="date" value={filters.to} onChange={(e) => setFilters({ to: e.target.value })} />
          </label>
          <label className="text-xs font-semibold text-muted">
            <span className="block mb-1">Sort</span>
            <FilterSelect value={filters.sort} onChange={(e) => setFilters({ sort: e.target.value })}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="total_desc">Highest total</option>
              <option value="total_asc">Lowest total</option>
            </FilterSelect>
          </label>
          {hasFilters && (
            <button
              type="button"
              onClick={() => setFilters({ status: '', q: '', from: '', to: '' })}
              className="h-9 inline-flex items-center gap-1 px-2 text-[13px] text-subtle hover:text-ink cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>

        {error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !data ? (
          <TableSkeleton cols={6} />
        ) : data.data.length === 0 ? (
          <EmptyState
            icon={<Package className="w-5 h-5" />}
            title={hasFilters ? 'No orders match' : 'No orders yet'}
            body={hasFilters ? 'Try another status, a wider date range or a different search.' : 'Orders appear here as soon as customers check out.'}
          />
        ) : (
          <>
            <div className={`overflow-x-auto transition-opacity ${isLoading ? 'opacity-60' : ''}`}>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-medium text-subtle border-b border-line">
                    <th className="px-5 sm:px-6 py-3 font-medium">Order</th>
                    <th className="px-3 py-3 font-medium">Customer</th>
                    <th className="px-3 py-3 font-medium">Items</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-3 py-3 font-medium">Tracking</th>
                    <th className="px-5 sm:px-6 py-3 font-medium text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.data.map((o) => (
                    <tr
                      key={o.id}
                      onClick={() => router.push(`/orders/${o.id}`)}
                      className="hover:bg-canvas cursor-pointer transition-colors"
                    >
                      <td className="px-5 sm:px-6 py-3.5">
                        <Link
                          href={`/orders/${o.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="font-semibold text-ink hover:text-brand hover:underline"
                        >
                          {o.orderNumber}
                        </Link>
                        <div className="text-xs text-subtle">{dateTime(o.createdAt)}</div>
                      </td>
                      <td className="px-3 py-3.5 max-w-[220px]">
                        <div className="font-medium text-ink truncate">{o.shippingAddress.fullName}</div>
                        <div className="text-xs text-subtle truncate">{o.contactEmail ?? o.customer?.email}</div>
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="flex -space-x-2">
                            {(o.preview ?? []).slice(0, 3).map((p, i) =>
                              p.imageUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  key={i}
                                  src={p.imageUrl}
                                  alt=""
                                  className="w-8 h-8 rounded-lg object-cover border-2 border-card bg-brand-soft"
                                />
                              ) : (
                                <span key={i} className="w-8 h-8 rounded-lg border-2 border-card bg-brand-soft" />
                              ),
                            )}
                          </div>
                          <span className="text-xs text-subtle whitespace-nowrap">
                            {o.itemCount} {o.itemCount === 1 ? 'item' : 'items'}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <OrderStatusBadge status={o.status} />
                      </td>
                      <td className="px-3 py-3.5 text-xs">
                        {o.trackingNumber ? (
                          <span className="font-mono text-ink">{o.trackingNumber}</span>
                        ) : (
                          <span className="text-subtle">—</span>
                        )}
                      </td>
                      <td className="px-5 sm:px-6 py-3.5 text-right font-semibold text-brand tnum whitespace-nowrap">
                        {money(o.pricing.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={data.meta} onPage={(p) => setFilters({ page: String(p) })} noun="orders" />
          </>
        )}
      </Card>
    </>
  );
}
