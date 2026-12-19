'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { toast } from 'react-toastify';
import { Ban, Hand, Mail, Phone, Truck } from 'lucide-react';
import { Badge, OrderStatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { TextField } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { ErrorState, Skeleton } from '@/components/ui/States';
import { useApi } from '@/hooks/useApi';
import { dateTime, money } from '@/lib/format';
import { ORDER_STATUS_LABEL } from '@/lib/status';
import type { Tone } from '@/lib/status';
import type { OrderDetail, Payment } from '@/lib/types';
import { DomainError, errorMessage } from '@/lib/errors';
import { cancelOrder, getOrder } from '@/services/ordersService';
import { CourierTrackingPanel } from './CourierTrackingPanel';
import { ManualStatusForm } from './ManualStatusForm';
import { OrderProgress } from './OrderProgress';

const PAYMENT_STYLE: Record<Payment['status'], Tone> = {
  succeeded: 'good',
  failed: 'bad',
  created: 'neutral',
  refunded: 'neutral',
};

function CancelDialog({ order, open, onClose, onDone }: { order: OrderDetail; open: boolean; onClose: () => void; onDone: (o: OrderDetail) => void }) {
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const paid = order.status !== 'pending_payment';

  const submit = async () => {
    setSaving(true);
    try {
      const updated = await cancelOrder(order.id, reason.trim());
      toast.success(`${order.orderNumber} cancelled. Stock is back on the shelf.${paid ? ' Payment marked refunded.' : ''}`);
      onDone(updated);
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Cancel ${order.orderNumber}?`}
      description="Stock is restored and the coupon use is released. This cannot be undone."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Keep order
          </Button>
          <Button variant="danger" onClick={submit} isLoading={saving}>
            Cancel order
          </Button>
        </>
      }
    >
      <TextField
        label="Reason"
        value={reason}
        maxLength={300}
        onChange={(e) => setReason(e.target.value)}
        placeholder="e.g. Address not serviceable"
        hint="Shown to the customer and on the order timeline."
      />
      {paid && (
        <p className="mt-4 text-[13px] text-muted bg-line-soft rounded-md px-3 py-2.5">
          This order was paid: its payment of {money(order.pricing.total)} is marked refunded.
        </p>
      )}
    </Modal>
  );
}

export function OrderDetailClient() {
  const { id } = useParams<{ id: string }>();
  const { data: order, error, reload, setData } = useApi(`order:${id}`, () => getOrder(id));
  const [tab, setTab] = useState<'manual' | 'courier' | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);

  if (error) {
    const notFound = error instanceof DomainError && error.status === 404;
    return (
      <>
        <PageHeader back={{ href: '/orders', label: 'All orders' }} title={notFound ? 'Order not found' : 'Order'} />
        <Card>
          <ErrorState error={error} onRetry={notFound ? undefined : reload} />
        </Card>
      </>
    );
  }

  if (!order) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24" />
        <Skeleton className="h-20" />
        <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  // Default tab: courier tracking once a shipment exists, manual otherwise.
  const activeTab = tab ?? (order.shipment ? 'courier' : 'manual');
  const canCancel = order.actions.nextStatuses.includes('cancelled');
  const a = order.shippingAddress;

  return (
    <>
      <PageHeader
        back={{ href: '/orders', label: 'All orders' }}
        eyebrow={`Placed ${dateTime(order.createdAt)}`}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            {order.orderNumber}
            <OrderStatusBadge status={order.status} />
          </span>
        }
        subtitle={`${order.items.length} ${order.items.length === 1 ? 'line' : 'lines'} · ${money(order.pricing.total)}`}
        actions={
          canCancel && (
            <Button variant="dangerGhost" onClick={() => setCancelOpen(true)} icon={<Ban className="w-4 h-4" />}>
              Cancel order
            </Button>
          )
        }
      />

      <Card className="mb-6">
        <CardBody>
          <OrderProgress order={order} />
        </CardBody>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px] items-start">
        <div className="space-y-6 min-w-0">
          {/* Fulfilment: the two ways to move an order */}
          {order.status !== 'cancelled' && (
            <Card>
              <CardHeader title="Fulfilment" subtitle="Update the status yourself, or attach the courier's tracking and let its scans drive the order." />
              <div className="px-5 sm:px-6 pt-4">
                <div role="tablist" aria-label="Fulfilment method" className="inline-flex gap-0.5">
                  {[
                    { key: 'manual' as const, label: 'Update by hand', icon: <Hand className="w-3.5 h-3.5" /> },
                    { key: 'courier' as const, label: 'Courier tracking', icon: <Truck className="w-3.5 h-3.5" /> },
                  ].map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === t.key}
                      onClick={() => setTab(t.key)}
                      className={`inline-flex items-center gap-1.5 px-2.5 h-8 rounded-md text-[13px] font-medium transition-colors cursor-pointer ${
                        activeTab === t.key ? 'bg-line-soft text-ink' : 'text-subtle hover:text-ink'
                      }`}
                    >
                      {t.icon}
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <CardBody>
                {activeTab === 'manual' ? (
                  <ManualStatusForm key={order.updatedAt} order={order} onUpdated={setData} />
                ) : (
                  <CourierTrackingPanel order={order} onChanged={reload} />
                )}
              </CardBody>
            </Card>
          )}

          {/* Items */}
          <Card>
            <CardHeader title="Items" />
            <ul className="divide-y divide-line">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-4 px-5 sm:px-6 py-4">
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.imageUrl} alt="" className="w-14 h-14 rounded-md object-cover border border-line shrink-0" />
                  ) : (
                    <span className="w-14 h-14 rounded-md bg-brand-soft border border-line shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <Link href={`/products/${item.productId}`} className="text-sm font-semibold text-ink hover:text-brand hover:underline">
                      {item.productName}
                    </Link>
                    <p className="text-xs text-subtle">
                      {item.variantName} · <span className="font-mono">{item.sku}</span>
                    </p>
                  </div>
                  <div className="text-right text-sm tnum">
                    <div className="text-subtle text-xs">
                      {money(item.unitPrice)} × {item.quantity}
                    </div>
                    <div className="font-semibold text-ink">{money(item.lineTotal)}</div>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="px-5 sm:px-6 py-4 border-t border-line text-sm space-y-1.5 tnum">
              <div className="flex justify-between text-muted">
                <dt>Subtotal</dt>
                <dd>{money(order.pricing.subtotal)}</dd>
              </div>
              {order.pricing.discount > 0 && (
                <div className="flex justify-between text-muted">
                  <dt>Discount{order.couponCode && <span className="font-mono text-xs ml-1">({order.couponCode})</span>}</dt>
                  <dd>−{money(order.pricing.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-muted">
                <dt>Shipping</dt>
                <dd>{order.pricing.shippingFee ? money(order.pricing.shippingFee) : 'Free'}</dd>
              </div>
              <div className="flex justify-between text-muted">
                <dt>Tax (GST)</dt>
                <dd>{money(order.pricing.tax)}</dd>
              </div>
              <div className="flex justify-between pt-2 mt-1 border-t border-line font-semibold text-ink text-base">
                <dt>Total</dt>
                <dd>{money(order.pricing.total)}</dd>
              </div>
            </dl>
          </Card>

          {/* Status history */}
          <Card>
            <CardHeader title="Order timeline" />
            <CardBody>
              <ol className="relative border-l-2 border-line ml-2 space-y-4">
                {[...order.history].reverse().map((h, i) => (
                  <li key={`${h.at}-${i}`} className="pl-5 relative">
                    <span className={`absolute -left-[7px] top-1 w-3 h-3 rounded-full border-2 border-card ${i === 0 ? 'bg-brand' : 'bg-line-strong'}`} aria-hidden />
                    <p className="text-sm font-semibold text-ink">{ORDER_STATUS_LABEL[h.to]}</p>
                    {h.note && <p className="text-xs text-muted mt-0.5">{h.note}</p>}
                    <p className="text-[11px] text-subtle mt-0.5">
                      {dateTime(h.at)} · {h.changedBy ? `${h.changedBy.name} (${h.changedBy.role})` : 'System'}
                    </p>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        </div>

        {/* Side column */}
        <div className="space-y-6">
          <Card>
            <CardHeader title="Customer" />
            <CardBody className="space-y-2.5 text-sm">
              <p className="font-semibold text-ink">{a.fullName}</p>
              {order.contactEmail && (
                <a href={`mailto:${order.contactEmail}`} className="flex items-center gap-2 text-muted hover:text-ink break-all">
                  <Mail className="w-4 h-4 shrink-0 text-subtle" /> {order.contactEmail}
                </a>
              )}
              {order.contactPhone && (
                <a href={`tel:${order.contactPhone}`} className="flex items-center gap-2 text-muted hover:text-ink">
                  <Phone className="w-4 h-4 shrink-0 text-subtle" /> {order.contactPhone}
                </a>
              )}
              <Link href={`/customers?q=${encodeURIComponent(order.contactEmail ?? a.fullName)}`} className="inline-block text-[13px] text-subtle underline underline-offset-2 hover:text-ink pt-1">
                View customer account
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Ship to" />
            <CardBody className="text-sm text-muted leading-relaxed">
              <p className="font-semibold text-ink">
                {a.fullName}
                {a.label && <span className="ml-2 text-[11px] font-semibold text-subtle">{a.label}</span>}
              </p>
              <p>{a.line1}</p>
              {a.line2 && <p>{a.line2}</p>}
              <p>
                {a.city}, {a.state} {a.postalCode}
              </p>
              <p>{a.country}</p>
              <p className="mt-1.5 flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-subtle" /> {a.phone}
              </p>
            </CardBody>
          </Card>

          {order.notes && (
            <Card>
              <CardHeader title="Customer note" />
              <CardBody className="text-sm text-ink italic">&ldquo;{order.notes}&rdquo;</CardBody>
            </Card>
          )}

          <Card>
            <CardHeader title="Payments" subtitle={order.paidAt ? `Paid ${dateTime(order.paidAt)}` : 'Not paid yet'} />
            {order.payments.length === 0 ? (
              <p className="px-6 py-5 text-sm text-muted">No payment attempts yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {order.payments.map((p) => (
                  <li key={p.id} className="px-5 sm:px-6 py-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-ink tnum">{money(p.amount)}</span>
                      <Badge tone={PAYMENT_STYLE[p.status]}>{p.status}</Badge>
                    </div>
                    <p className="text-[11px] text-subtle mt-0.5 font-mono break-all">
                      {p.provider} · {p.providerPaymentId}
                    </p>
                    <p className="text-[11px] text-subtle">
                      {dateTime(p.createdAt)}
                      {p.failureReason && <span className="text-danger"> · {p.failureReason.replace(/_/g, ' ').toLowerCase()}</span>}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <CancelDialog order={order} open={cancelOpen} onClose={() => setCancelOpen(false)} onDone={setData} />
    </>
  );
}
