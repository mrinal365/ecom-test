'use client';

import React, { useState } from 'react';
import { CalendarClock, ExternalLink, Info, Pencil } from 'lucide-react';
import { Badge, ShipmentStatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ErrorState, Skeleton } from '@/components/ui/States';
import { useApi } from '@/hooks/useApi';
import { dateTime } from '@/lib/format';
import { SHIPPABLE, SHIPMENT_STATUS_LABEL } from '@/lib/status';
import type { OrderDetail, ShipmentEvent } from '@/lib/types';
import { getShipment, listCarriers } from '@/services/ordersService';
import { AttachTrackingForm } from './AttachTrackingForm';
import { TrackingEventForm } from './TrackingEventForm';

const SOURCE_LABEL: Record<ShipmentEvent['source'], string> = {
  admin: 'Admin',
  carrier: 'Courier',
  system: 'System',
};

function EventList({ events }: { events: ShipmentEvent[] }) {
  return (
    <ol className="relative border-l-2 border-line ml-2 space-y-4">
      {events.map((e, i) => (
        <li key={`${e.recordedAt}-${i}`} className="pl-5 relative">
          <span
            className={`absolute -left-[7px] top-1 w-3 h-3 rounded-full border-2 border-card ${
              !e.applied ? 'bg-line-strong' : i === 0 ? 'bg-brand' : 'bg-line-strong'
            }`}
            aria-hidden
          />
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-sm font-semibold ${e.applied ? 'text-ink' : 'text-subtle line-through decoration-1'}`}>
              {SHIPMENT_STATUS_LABEL[e.status]}
            </span>
            <Badge tone={'neutral'}>{SOURCE_LABEL[e.source]}</Badge>
            {!e.applied && (
              <span className="text-[11px] text-subtle" title="Older than the latest scan, or not a legal next step; kept for the record">
                not applied
              </span>
            )}
          </div>
          <p className="text-xs text-muted mt-0.5">
            {[e.description, e.location].filter(Boolean).join(' · ') || '—'}
          </p>
          <p className="text-[11px] text-subtle mt-0.5">{dateTime(e.occurredAt)}</p>
        </li>
      ))}
    </ol>
  );
}

/** Option B: courier tracking. Attach carrier + tracking number, then record scans. */
export function CourierTrackingPanel({ order, onChanged }: { order: OrderDetail; onChanged: () => void }) {
  const [editing, setEditing] = useState(false);
  const carriers = useApi('carriers', listCarriers);
  // Re-fetch the shipment (with its events) when the order changes. A scan that
  // does not move the order (a second in_transit) leaves updatedAt alone, so
  // tracking changes also reload it directly through `changed`.
  const shipment = useApi(order.shipment ? `shipment:${order.id}:${order.updatedAt}` : null, () => getShipment(order.id));
  const changed = () => {
    shipment.reload();
    onChanged();
  };

  if (!order.shipment) {
    if (!SHIPPABLE.includes(order.status)) {
      return (
        <p className="flex gap-2 text-sm text-muted">
          <Info className="w-4 h-4 mt-0.5 shrink-0 text-subtle" />
          {order.status === 'pending_payment'
            ? 'Tracking can be attached once the order is paid.'
            : order.status === 'cancelled'
              ? 'This order was cancelled; it will not ship.'
              : 'This order was completed without courier tracking.'}
        </p>
      );
    }
    if (carriers.error) return <ErrorState error={carriers.error} onRetry={carriers.reload} />;
    if (!carriers.data) return <Skeleton className="h-40" />;
    return (
      <div>
        <p className="text-sm text-muted mb-4">
          Book the pickup with the courier, then attach its tracking number here. The order moves to <b>Processing</b> now and
          follows the courier&apos;s scans from then on.
        </p>
        <AttachTrackingForm orderId={order.id} carriers={carriers.data} onSaved={onChanged} />
      </div>
    );
  }

  const s = shipment.data ?? order.shipment;

  return (
    <div className="space-y-6">
      {/* Tracking summary */}
      <div className="rounded-md bg-canvas p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div>
              <p className="text-xs text-subtle">{s.carrierName}</p>
              <p className="font-mono text-base font-semibold text-ink">{s.trackingNumber}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs text-muted">
                <ShipmentStatusBadge status={s.status} />
                {s.estimatedDeliveryAt && (
                  <span className="inline-flex items-center gap-1">
                    <CalendarClock className="w-3.5 h-3.5" /> Expected {dateTime(s.estimatedDeliveryAt)}
                  </span>
                )}
                {s.trackingUrl && (
                  <a href={s.trackingUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-ink underline underline-offset-2 hover:text-ink">
                    Courier page <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          </div>
          {s.status !== 'delivered' && !editing && (
            <Button variant="secondary" size="sm" onClick={() => setEditing(true)} icon={<Pencil className="w-3.5 h-3.5" />}>
              Edit tracking
            </Button>
          )}
        </div>

        {editing && carriers.data && (
          <div className="mt-5 pt-5 border-t border-line">
            <AttachTrackingForm
              orderId={order.id}
              carriers={carriers.data}
              existing={s}
              onCancel={() => setEditing(false)}
              onSaved={() => {
                setEditing(false);
                changed();
              }}
            />
          </div>
        )}
      </div>

      {/* New event */}
      {s.status !== 'delivered' && (
        <div>
          <h3 className="text-sm font-semibold text-ink mb-3">Add a tracking update</h3>
          <TrackingEventForm orderId={order.id} shipment={s} onSaved={changed} />
        </div>
      )}

      {/* Event history */}
      <div>
        <h3 className="text-sm font-semibold text-ink mb-3">Tracking history</h3>
        {shipment.error ? (
          <ErrorState error={shipment.error} onRetry={shipment.reload} />
        ) : !shipment.data?.events ? (
          <Skeleton className="h-24" />
        ) : (
          <EventList events={shipment.data.events} />
        )}
      </div>
    </div>
  );
}
