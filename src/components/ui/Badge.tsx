import React from 'react';
import {
  ORDER_STATUS_LABEL,
  ORDER_STATUS_TONE,
  PRODUCT_STATUS_LABEL,
  PRODUCT_STATUS_TONE,
  SHIPMENT_STATUS_LABEL,
  SHIPMENT_STATUS_TONE,
  type Tone,
} from '@/lib/status';
import type { OrderStatus, ProductStatus, ShipmentStatus } from '@/lib/types';

const DOT: Record<Tone, string> = {
  neutral: 'bg-[#A3A3A3]',
  progress: 'bg-accent',
  good: 'bg-[#15803D]',
  bad: 'bg-danger',
  warn: 'bg-[#B45309]',
};

/** A plain grey chip; a small dot carries the state, the text names it. */
export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-1.5 py-px rounded bg-line-soft text-xs font-medium text-ink whitespace-nowrap">
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${DOT[tone]}`} aria-hidden />
      {children}
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={ORDER_STATUS_TONE[status]}>{ORDER_STATUS_LABEL[status]}</Badge>;
}

export function ShipmentStatusBadge({ status }: { status: ShipmentStatus }) {
  return <Badge tone={SHIPMENT_STATUS_TONE[status]}>{SHIPMENT_STATUS_LABEL[status]}</Badge>;
}

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  return <Badge tone={PRODUCT_STATUS_TONE[status]}>{PRODUCT_STATUS_LABEL[status]}</Badge>;
}
