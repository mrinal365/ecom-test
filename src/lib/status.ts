/**
 * Labels, badge styles and transition rules for order and shipment statuses.
 * The transition tables mirror backend/src/modules/orders/orderStatus.js and
 * shipments/shipmentStatus.js; the backend stays the authority and rejects
 * anything illegal with a 422, which the UI shows as-is.
 */
import type { OrderStatus, ProductStatus, ShipmentStatus } from './types';

export const ORDER_STATUSES: OrderStatus[] = [
  'pending_payment',
  'paid',
  'processing',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: 'Awaiting payment',
  paid: 'Paid',
  processing: 'Processing',
  shipped: 'Shipped',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

/** neutral = waiting, progress = moving, good = done, bad = failed/stopped. */
export type Tone = 'neutral' | 'progress' | 'good' | 'bad' | 'warn';

export const ORDER_STATUS_TONE: Record<OrderStatus, Tone> = {
  pending_payment: 'neutral',
  paid: 'progress',
  processing: 'progress',
  shipped: 'progress',
  out_for_delivery: 'progress',
  delivered: 'good',
  cancelled: 'bad',
};

/** The happy path, used to draw the progress stepper on an order. */
export const FULFILMENT_STEPS: OrderStatus[] = ['paid', 'processing', 'shipped', 'out_for_delivery', 'delivered'];

export const SHIPMENT_STATUS_LABEL: Record<ShipmentStatus, string> = {
  label_created: 'Label created',
  picked_up: 'Picked up',
  in_transit: 'In transit',
  out_for_delivery: 'Out for delivery',
  delivery_failed: 'Delivery failed',
  delivered: 'Delivered',
};

export const SHIPMENT_STATUS_TONE: Record<ShipmentStatus, Tone> = {
  label_created: 'neutral',
  picked_up: 'progress',
  in_transit: 'progress',
  out_for_delivery: 'progress',
  delivery_failed: 'bad',
  delivered: 'good',
};

/** Statuses a tracking event may carry (label_created only comes from attaching tracking). */
export const EVENT_STATUSES: ShipmentStatus[] = ['picked_up', 'in_transit', 'out_for_delivery', 'delivery_failed', 'delivered'];

const RANK: Record<ShipmentStatus, number> = {
  label_created: 0,
  picked_up: 1,
  in_transit: 2,
  out_for_delivery: 3,
  delivery_failed: 3,
  delivered: 4,
};

export function canMoveShipment(from: ShipmentStatus, to: ShipmentStatus): boolean {
  if (from === 'delivered' || to === 'label_created') return false;
  if (from === 'in_transit' && to === 'in_transit') return true;
  if (to === 'delivery_failed') return from === 'out_for_delivery';
  if (from === 'delivery_failed') return ['in_transit', 'out_for_delivery', 'delivered'].includes(to);
  return RANK[to] > RANK[from];
}

export function nextShipmentStatuses(from: ShipmentStatus): ShipmentStatus[] {
  return EVENT_STATUSES.filter((s) => canMoveShipment(from, s));
}

/** Order statuses from which tracking can be attached (the backend needs a paid order). */
export const SHIPPABLE: OrderStatus[] = ['paid', 'processing', 'shipped', 'out_for_delivery'];

export const PRODUCT_STATUS_LABEL: Record<ProductStatus, string> = {
  draft: 'Draft',
  active: 'Active',
  archived: 'Archived',
};

export const PRODUCT_STATUS_TONE: Record<ProductStatus, Tone> = {
  draft: 'neutral',
  active: 'good',
  archived: 'bad',
};
