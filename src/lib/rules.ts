/**
 * Business rules of the store, enforced by the Redux data layer.
 *  - Order and shipment state machines: ported from backend/src/modules/orders/orderStatus.js
 *    and shipments/shipmentStatus.js, so this dashboard behaves like the API-backed one.
 *  - Pricing: ce_user_fe's checkout rule (₹79 shipping, free from ₹999, no tax).
 */
import type { Coupon, OrderStatus, Paise, ShipmentStatus } from './types';

// ─── orders ───

export const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ['paid', 'cancelled'],
  paid: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['out_for_delivery', 'delivered'],
  out_for_delivery: ['delivered'],
  delivered: [],
  cancelled: [],
};

/** The forward path used when an order has to catch up several steps at once. */
export const FULFILMENT_PATH: OrderStatus[] = ['paid', 'processing', 'shipped', 'out_for_delivery', 'delivered'];

/** Statuses an admin may set by hand (paid only comes from a confirmed payment). */
export const ADMIN_SETTABLE: OrderStatus[] = ['processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'];

/** Statuses that count as a real purchase (revenue, best sellers). */
export const PURCHASED_STATUSES: OrderStatus[] = ['paid', 'processing', 'shipped', 'out_for_delivery', 'delivered'];

/** Tracking can be attached once an order is paid and until it is delivered. */
export const SHIPPABLE: OrderStatus[] = ['paid', 'processing', 'shipped', 'out_for_delivery'];

export const canTransition = (from: OrderStatus, to: OrderStatus) => TRANSITIONS[from].includes(to);

export const nextStatusesFor = (status: OrderStatus) => ADMIN_SETTABLE.filter((s) => canTransition(status, s));

export function isAhead(from: OrderStatus, to: OrderStatus) {
  const a = FULFILMENT_PATH.indexOf(from);
  const b = FULFILMENT_PATH.indexOf(to);
  return a !== -1 && b !== -1 && b > a;
}

/**
 * The legal steps from `from` to `target`, jumping straight there when the
 * machine allows it (shipped → delivered). Empty when `target` is not ahead,
 * so a late or repeated event can never move an order backwards.
 */
export function stepsTo(from: OrderStatus, target: OrderStatus): OrderStatus[] {
  if (!isAhead(from, target)) return [];
  const steps: OrderStatus[] = [];
  let current = from;
  while (current !== target) {
    const next = canTransition(current, target) ? target : FULFILMENT_PATH[FULFILMENT_PATH.indexOf(current) + 1];
    steps.push(next);
    current = next;
  }
  return steps;
}

// ─── shipments ───

/** Order status implied by a shipment status. delivery_failed implies none (the order waits). */
export const ORDER_STATUS_FOR: Partial<Record<ShipmentStatus, OrderStatus>> = {
  label_created: 'processing',
  picked_up: 'shipped',
  in_transit: 'shipped',
  out_for_delivery: 'out_for_delivery',
  delivered: 'delivered',
};

/** Shipment status recorded when an admin moves the order by hand. */
export const SHIPMENT_STATUS_FOR_ORDER: Partial<Record<OrderStatus, ShipmentStatus>> = {
  shipped: 'picked_up',
  out_for_delivery: 'out_for_delivery',
  delivered: 'delivered',
};

export const DEFAULT_DESCRIPTION: Record<ShipmentStatus, string> = {
  label_created: 'Shipping label created',
  picked_up: 'Picked up by courier',
  in_transit: 'In transit',
  out_for_delivery: 'Out for delivery',
  delivery_failed: 'Delivery attempt failed',
  delivered: 'Delivered',
};

export const CARRIERS = [
  { code: 'delhivery', name: 'Delhivery' },
  { code: 'bluedart', name: 'Blue Dart' },
  { code: 'dtdc', name: 'DTDC' },
  { code: 'ecom_express', name: 'Ecom Express' },
  { code: 'xpressbees', name: 'Xpressbees' },
  { code: 'shadowfax', name: 'Shadowfax' },
  { code: 'india_post', name: 'India Post' },
  { code: 'other', name: 'Other' },
];

export function carrierName(code: string, customName?: string) {
  if (code === 'other') return customName ?? 'Other';
  return CARRIERS.find((c) => c.code === code)?.name ?? code;
}

// ─── pricing (ce_user_fe checkout) ───

export const CURRENCY = 'INR';
export const SHIPPING_FEE: Paise = 79_00;
export const FREE_SHIPPING_FROM: Paise = 999_00;

/** "₹1,690" (ce_user_fe price string) → 169000 paise. */
export const parsePrice = (price: string): Paise => Math.round(Number(price.replace(/[^\d.]/g, '')) * 100);

export function couponDiscount(coupon: Pick<Coupon, 'type' | 'value' | 'maxDiscount'>, subtotal: Paise): Paise {
  const raw = coupon.type === 'percentage' ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  return Math.min(subtotal, coupon.maxDiscount != null ? Math.min(raw, coupon.maxDiscount) : raw);
}

export function priceBreakdown(subtotal: Paise, coupon: Pick<Coupon, 'type' | 'value' | 'maxDiscount'> | null) {
  const discount = coupon ? couponDiscount(coupon, subtotal) : 0;
  const afterDiscount = subtotal - discount;
  const shippingFee = subtotal === 0 || afterDiscount >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
  return { subtotal, discount, shippingFee, tax: 0, total: afterDiscount + shippingFee, currency: CURRENCY };
}

// ─── catalog ───

export const LOW_STOCK_THRESHOLD = 5;

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SKU_RE = /^[A-Z0-9][A-Z0-9-_]{1,63}$/;
export const COUPON_CODE_RE = /^[A-Z0-9_-]{3,32}$/;
export const TRACKING_RE = /^[A-Z0-9-]{4,40}$/;
