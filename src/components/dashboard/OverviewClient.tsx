'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { OrderStatusBadge } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States';
import { useApi } from '@/hooks/useApi';
import { money, num, timeAgo } from '@/lib/format';
import { ORDER_STATUS_LABEL } from '@/lib/status';
import type { OrderStatus } from '@/lib/types';
import { getDashboard } from '@/services/dashboardService';
import { listOrders } from '@/services/ordersService';
import { SalesChart } from './SalesChart';

const RANGES = [7, 14, 30, 90];

/** The statuses that need someone to act, in the order work happens. */
const QUEUE: { status: OrderStatus; action: string }[] = [
  { status: 'paid', action: 'Ready to pack' },
  { status: 'processing', action: 'Ready to ship' },
  { status: 'shipped', action: 'With the courier' },
  { status: 'out_for_delivery', action: 'Arriving today' },
  { status: 'pending_payment', action: 'Waiting on payment' },
];

/** Spans on the page's 4-column grid (2 columns below xl). */
const WIDE = 'col-span-2 xl:col-span-3';
const SIDE = 'col-span-2 xl:col-span-1';

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <Card className="p-5">
      <div className="text-[13px] text-subtle">{label}</div>
      <div className="mt-1 text-2xl font-semibold tracking-tight text-ink tnum">{value}</div>
      {note && <div className="text-xs text-subtle mt-1">{note}</div>}
    </Card>
  );
}

const viewAll = (href: string, label: string) => (
  <Link href={href} className="text-[13px] text-subtle hover:text-ink inline-flex items-center gap-1">
    {label} <ArrowRight className="w-3.5 h-3.5" />
  </Link>
);

export function OverviewClient() {
  const [days, setDays] = useState(14);
  const stats = useApi(`dashboard:${days}`, () => getDashboard(days));
  const recent = useApi('recent-orders', () => listOrders({ limit: 6, sort: 'newest' }));
  const d = stats.data;

  return stats.error ? (
    <Card>
      <ErrorState error={stats.error} onRetry={stats.reload} />
    </Card>
  ) : (
    /* One grid for the whole page: four equal columns, one gap. Stats take a column each,
       the wide cards take three, the side cards take the fourth, so every edge lines up. */
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-6">
      {!d ? (
        Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[106px] rounded-lg" />)
      ) : (
        <>
          <Stat label="Revenue today" value={money(d.revenue.today, { whole: true })} note={`${money(d.revenue.last7Days, { whole: true })} in the last 7 days`} />
          <Stat label="Revenue, 30 days" value={money(d.revenue.last30Days, { whole: true })} note={`${money(d.revenue.allTime, { whole: true })} all time`} />
          <Stat label="Paid orders" value={num(d.revenue.paidOrders)} note={`Average ${money(d.revenue.averageOrderValue, { whole: true })}`} />
          <Stat label="Customers" value={num(d.customers.total)} note={`${num(d.customers.newLast30Days)} new in 30 days`} />
        </>
      )}

      <Card className={`${WIDE} min-w-0`}>
        <CardHeader
          title="Sales"
          subtitle="Revenue from paid orders"
          action={
            <div role="group" aria-label="Chart range" className="flex gap-0.5">
              {RANGES.map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={days === r}
                  onClick={() => setDays(r)}
                  className={`px-2 h-7 rounded-md text-[13px] transition-colors cursor-pointer ${
                    days === r ? 'bg-line-soft text-ink font-medium' : 'text-subtle hover:text-ink'
                  }`}
                >
                  {r}d
                </button>
              ))}
            </div>
          }
        />
        <CardBody>{d ? <SalesChart data={d.dailySales} /> : <Skeleton className="h-[260px]" />}</CardBody>
      </Card>

      <Card className={SIDE}>
        <CardHeader title="To do" subtitle="Orders waiting on the next step" />
        <ul className="border-t border-line divide-y divide-line">
          {QUEUE.map((q) => {
            const count = d?.ordersByStatus[q.status] ?? 0;
            return (
              <li key={q.status}>
                <Link href={`/orders?status=${q.status}`} className="flex items-center gap-3 px-5 py-3 hover:bg-canvas transition-colors">
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm text-ink">{ORDER_STATUS_LABEL[q.status]}</span>
                    <span className="block text-xs text-subtle">{q.action}</span>
                  </span>
                  {d ? (
                    <span className={`text-sm font-medium tnum ${count ? 'text-ink' : 'text-line-strong'}`}>{count}</span>
                  ) : (
                    <Skeleton className="w-5 h-4" />
                  )}
                  <ChevronRight className="w-4 h-4 text-line-strong" />
                </Link>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card className={`${WIDE} min-w-0`}>
        <CardHeader title="Recent orders" action={viewAll('/orders', 'All orders')} />
        {recent.error ? (
          <ErrorState error={recent.error} onRetry={recent.reload} />
        ) : !recent.data ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-8" />
            ))}
          </div>
        ) : recent.data.data.length === 0 ? (
          <EmptyState title="No orders yet" body="New orders show up here as soon as they are placed." />
        ) : (
          <ul className="border-t border-line divide-y divide-line">
            {recent.data.data.map((o) => (
              <li key={o.id}>
                <Link href={`/orders/${o.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-canvas transition-colors">
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-medium text-ink">{o.orderNumber}</span>
                    <span className="block text-xs text-subtle truncate">
                      {o.shippingAddress.fullName} · {timeAgo(o.createdAt)}
                    </span>
                  </span>
                  <OrderStatusBadge status={o.status} />
                  <span className="w-24 text-right text-sm text-ink tnum">{money(o.pricing.total, { whole: true })}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Best sellers stretches so the column ends level with Recent orders. */}
      <div className={`${SIDE} flex flex-col gap-6`}>
        <Card>
          <CardHeader title="Low stock" subtitle={d ? `${d.lowStock.threshold} or fewer left` : undefined} />
          {!d ? (
            <div className="px-5 pb-5">
              <Skeleton className="h-20" />
            </div>
          ) : d.lowStock.variants.length === 0 ? (
            <p className="px-5 pb-5 text-[13px] text-muted">Everything is well stocked.</p>
          ) : (
            <ul className="border-t border-line divide-y divide-line">
              {d.lowStock.variants.map((v) => (
                <li key={v.id}>
                  <Link href={`/products/${v.productId}`} className="flex items-center gap-3 px-5 py-3 hover:bg-canvas transition-colors">
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm text-ink truncate">{v.productName}</span>
                      <span className="block text-xs text-subtle truncate">{v.name}</span>
                    </span>
                    <span className={`text-[13px] tnum ${v.stock === 0 ? 'text-danger font-medium' : 'text-ink'}`}>
                      {v.stock === 0 ? 'Sold out' : `${v.stock} left`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="flex-1">
          <CardHeader title="Best sellers" subtitle="By units sold" />
          {!d ? (
            <div className="px-5 pb-5">
              <Skeleton className="h-20" />
            </div>
          ) : d.topProducts.length === 0 ? (
            <p className="px-5 pb-5 text-[13px] text-muted">Nothing sold yet.</p>
          ) : (
            <ol className="border-t border-line divide-y divide-line">
              {d.topProducts.map((p, i) => (
                <li key={p.productId}>
                  <Link href={`/products/${p.productId}`} className="flex items-center gap-3 px-5 py-3 hover:bg-canvas transition-colors">
                    <span className="w-4 text-xs text-subtle tnum">{i + 1}</span>
                    <span className="flex-1 min-w-0 text-sm text-ink truncate">{p.productName}</span>
                    <span className="text-right">
                      <span className="block text-[13px] text-ink tnum">{num(p.unitsSold)} sold</span>
                      <span className="block text-xs text-subtle tnum">{money(p.revenue, { whole: true })}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  );
}
