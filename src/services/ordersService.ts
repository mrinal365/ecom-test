/**
 * Orders and courier tracking, on the Redux store.
 *
 * Two ways to run fulfilment, usable on the same order (as in the backend):
 *   A. Manual: move the order along by hand. If tracking is attached, the
 *      shipment is kept in step.
 *   B. Courier tracking: attach carrier + tracking number, then record scans
 *      (typed in, or "simulated" as if the courier pushed them). The order follows.
 */
import { conflict, notFound, unprocessable, validator, DomainError } from '@/lib/errors';
import {
  canTransition,
  CARRIERS,
  carrierName,
  DEFAULT_DESCRIPTION,
  ORDER_STATUS_FOR,
  SHIPPABLE,
  SHIPMENT_STATUS_FOR_ORDER,
  stepsTo,
  TRACKING_RE,
} from '@/lib/rules';
import { canMoveShipment, EVENT_STATUSES } from '@/lib/status';
import type { Carrier, OrderDetail, OrderStatus, OrderSummary, Paginated, Shipment, ShipmentStatus } from '@/lib/types';
import { paginate, toOrderDetail, toOrderSummary, toShipment } from '@/store/selectors';
import {
  orderAdvanced,
  orderCancelled,
  shipmentCreated,
  shipmentDetailsChanged,
  shipmentEventRecorded,
  type OrderRow,
  type OrderStep,
  type ShipmentRow,
} from '@/store/slices/dbSlice';
import { actor, clean, db, dispatch, isHttpUrl, isIsoDate, newId, nowIso } from './store';

export type OrderSort = 'newest' | 'oldest' | 'total_desc' | 'total_asc';

export interface OrderFilters {
  page?: number;
  limit?: number;
  status?: OrderStatus;
  /** Order number, customer email or customer name. */
  q?: string;
  from?: string;
  to?: string;
  sort?: OrderSort;
}

function findOrder(id: string): OrderRow {
  const order = db().orders.find((o) => o.id === id);
  if (!order) throw notFound('Order', 'ORDER_NOT_FOUND');
  return order;
}

const detail = (id: string) => toOrderDetail(db(), findOrder(id));

/** "2026-12-01" → local start or end of that day. */
const dayBound = (date: string, end: boolean) => {
  if (date.length > 10) return new Date(date).getTime();
  const [y, m, d] = date.split('-').map(Number);
  return end ? new Date(y, m - 1, d, 23, 59, 59, 999).getTime() : new Date(y, m - 1, d).getTime();
};

export async function listOrders(filters: OrderFilters): Promise<Paginated<OrderSummary>> {
  const f = clean(filters);
  const state = db();
  const q = f.q?.trim().toLowerCase();
  const users = new Map(state.users.map((u) => [u.id, u]));
  let rows = state.orders.filter((o) => {
    if (f.status && o.status !== f.status) return false;
    const t = new Date(o.createdAt).getTime();
    if (f.from && t < dayBound(f.from, false)) return false;
    if (f.to && t > dayBound(f.to, true)) return false;
    if (q) {
      const u = users.get(o.userId);
      const hay = [o.orderNumber, u?.email, u?.name, o.contactEmail, o.shippingAddress.fullName].filter(Boolean).join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const sort = f.sort ?? 'newest';
  rows = [...rows].sort((a, b) =>
    sort === 'oldest'
      ? a.createdAt.localeCompare(b.createdAt)
      : sort === 'total_desc'
        ? b.pricing.total - a.pricing.total
        : sort === 'total_asc'
          ? a.pricing.total - b.pricing.total
          : b.createdAt.localeCompare(a.createdAt),
  );
  const page = paginate(rows, f.page, f.limit);
  return { data: page.data.map((o) => toOrderSummary(state, o)), meta: page.meta };
}

export async function getOrder(id: string): Promise<OrderDetail> {
  return detail(id);
}

/** Keeps an attached shipment in step when the order is moved by hand (backend mirrorOrderStatus). */
function mirrorShipment(orderId: string, status: OrderStatus, note: string | null, at: string) {
  const target = SHIPMENT_STATUS_FOR_ORDER[status];
  if (!target) return;
  const shipment = db().shipments.find((s) => s.orderId === orderId);
  if (!shipment || shipment.status === target || !canMoveShipment(shipment.status, target)) return;
  dispatch(
    shipmentEventRecorded({
      shipmentId: shipment.id,
      status: target,
      location: null,
      description: note ?? DEFAULT_DESCRIPTION[target],
      occurredAt: at,
      source: 'admin',
      applied: true,
      externalEventId: null,
      recordedAt: at,
    }),
  );
}

/** Option A: move the order along by hand. Only legal next steps are accepted. */
export async function updateOrderStatus(id: string, status: OrderStatus, note?: string): Promise<OrderDetail> {
  const v = validator();
  v.check(!note || note.trim().length <= 300, 'note', 'Note: at most 300 characters');
  v.done();
  if (status === 'cancelled') return cancelOrder(id, note);
  if (status === 'paid') throw new DomainError(403, 'PAYMENT_REQUIRED', 'Orders become paid only through a confirmed payment');
  const order = findOrder(id);
  if (!canTransition(order.status, status)) {
    throw unprocessable(`Order cannot move from ${order.status} to ${status}`, 'INVALID_STATUS_TRANSITION', { from: order.status, to: status });
  }
  const at = nowIso();
  const text = note?.trim() || null;
  dispatch(orderAdvanced({ orderId: id, steps: [{ from: order.status, to: status, note: text }], at, by: actor() }));
  mirrorShipment(id, status, text, at);
  return detail(id);
}

export async function cancelOrder(id: string, reason?: string): Promise<OrderDetail> {
  const v = validator();
  v.check(!reason || reason.trim().length <= 300, 'reason', 'Reason: at most 300 characters');
  v.done();
  const order = findOrder(id);
  if (!canTransition(order.status, 'cancelled')) {
    throw unprocessable(
      order.status === 'cancelled' ? 'Order is already cancelled' : `Order cannot move from ${order.status} to cancelled`,
      'INVALID_STATUS_TRANSITION',
      { from: order.status, to: 'cancelled' },
    );
  }
  dispatch(orderCancelled({ orderId: id, reason: reason?.trim() || null, at: nowIso(), by: actor() }));
  return detail(id);
}

// ─── Option B: courier tracking ───

export interface AttachShipmentInput {
  carrier: string;
  carrierName?: string;
  trackingNumber: string;
  trackingUrl?: string | null;
  estimatedDeliveryAt?: string | null;
  note?: string;
}

export interface ShipmentEventInput {
  status: ShipmentStatus;
  location?: string;
  description?: string;
  occurredAt?: string;
}

export interface ShipmentEventResult {
  result: { status: string; applied: boolean; shipmentStatus: ShipmentStatus; orderAdvancedTo: OrderStatus[] };
  shipment: Shipment;
}

export interface SimulateResult {
  webhook: { received: boolean; eventId: string; status: string; applied: boolean; shipmentStatus: ShipmentStatus; orderAdvancedTo: OrderStatus[] };
  shipment: Shipment;
}

export async function listCarriers(): Promise<Carrier[]> {
  return CARRIERS;
}

function findShipment(orderId: string): ShipmentRow {
  findOrder(orderId);
  const shipment = db().shipments.find((s) => s.orderId === orderId);
  if (!shipment) throw notFound('Shipment', 'SHIPMENT_NOT_FOUND');
  return shipment;
}

export async function getShipment(orderId: string): Promise<Shipment> {
  return toShipment(db(), findShipment(orderId), true);
}

/** Moves the order to the status a shipment event implies, one legal step at a time. */
function advanceFromShipment(orderId: string, target: OrderStatus, note: string, at: string): OrderStatus[] {
  const order = findOrder(orderId);
  if (order.status === 'cancelled') return [];
  const steps = stepsTo(order.status, target);
  if (!steps.length) return [];
  let from: OrderStatus = order.status;
  const rows: OrderStep[] = steps.map((to) => {
    const step = { from, to, note: to === target ? note : 'Advanced automatically' };
    from = to;
    return step;
  });
  dispatch(orderAdvanced({ orderId, steps: rows, at, by: actor() }));
  return steps;
}

/** Attach tracking, or correct it (same call). */
export async function attachShipment(orderId: string, input: AttachShipmentInput): Promise<Shipment> {
  const trackingNumber = (input.trackingNumber ?? '').trim().toUpperCase();
  const custom = input.carrierName?.trim();
  const v = validator();
  v.check(CARRIERS.some((c) => c.code === input.carrier), 'carrier', 'Choose a courier');
  v.check(input.carrier !== 'other' || (!!custom && custom.length >= 2 && custom.length <= 60), 'carrierName', 'Courier name is required when the courier is "Other"');
  v.check(TRACKING_RE.test(trackingNumber), 'trackingNumber', 'Tracking number: 4–40 letters, digits or -');
  v.check(!input.trackingUrl || isHttpUrl(input.trackingUrl), 'trackingUrl', 'Tracking link must be a full http(s) URL');
  v.check(!input.estimatedDeliveryAt || isIsoDate(input.estimatedDeliveryAt), 'estimatedDeliveryAt', 'Expected delivery must be a valid date');
  v.check(!input.note || input.note.trim().length <= 300, 'note', 'Note: at most 300 characters');
  v.done();

  const order = findOrder(orderId);
  if (!SHIPPABLE.includes(order.status)) {
    throw unprocessable(`Order is ${order.status}; tracking can be attached once it is paid`, 'ORDER_NOT_SHIPPABLE', { status: order.status });
  }
  const name = carrierName(input.carrier, custom);
  const existing = db().shipments.find((s) => s.orderId === orderId);
  const taken = db().shipments.some((s) => s.carrier === input.carrier && s.trackingNumber === trackingNumber && s.id !== existing?.id);
  if (taken) throw conflict(`Tracking number ${trackingNumber} is already used for another ${name} shipment`, 'TRACKING_NUMBER_TAKEN');

  const at = nowIso();
  const details = {
    carrier: input.carrier,
    carrierName: name,
    trackingNumber,
    trackingUrl: input.trackingUrl || null,
    estimatedDeliveryAt: input.estimatedDeliveryAt || null,
  };
  if (existing) {
    if (existing.status === 'delivered') throw unprocessable('Shipment is already delivered', 'SHIPMENT_DELIVERED');
    dispatch(
      shipmentDetailsChanged({
        shipmentId: existing.id,
        changes: { ...details, updatedAt: at },
        event: {
          shipmentId: existing.id,
          status: existing.status,
          location: null,
          description: `Tracking details updated: ${name} ${trackingNumber}`,
          occurredAt: at,
          source: 'admin',
          applied: false,
          externalEventId: null,
          recordedAt: at,
        },
      }),
    );
  } else {
    const id = newId('sh');
    dispatch(
      shipmentCreated({
        shipment: { id, orderId, ...details, status: 'label_created', lastEventAt: at, pickedUpAt: null, deliveredAt: null, createdAt: at, updatedAt: at },
        event: {
          shipmentId: id,
          status: 'label_created',
          location: null,
          description: `Shipment created with ${name}, tracking ${trackingNumber}`,
          occurredAt: at,
          source: 'admin',
          applied: true,
          externalEventId: null,
          recordedAt: at,
        },
      }),
    );
    advanceFromShipment(orderId, 'processing', input.note?.trim() || `Packed. Shipping with ${name}`, at);
  }
  return getShipment(orderId);
}

function validateEvent(input: ShipmentEventInput) {
  const v = validator();
  v.check(EVENT_STATUSES.includes(input.status), 'status', 'Choose a tracking status');
  v.check(!input.location || input.location.trim().length <= 120, 'location', 'Location: at most 120 characters');
  v.check(!input.description || input.description.trim().length <= 300, 'description', 'Description: at most 300 characters');
  v.check(!input.occurredAt || isIsoDate(input.occurredAt), 'occurredAt', 'Time must be a valid date');
  v.done();
}

/**
 * Records one tracking event (backend applyTrackingEvent).
 *   strict (admin typed it): an illegal move is an error.
 *   carrier (simulated webhook): illegal or older-than-latest events are kept with applied = false,
 *   so the timeline is complete but the status never goes backwards.
 */
function applyTrackingEvent(orderId: string, input: ShipmentEventInput, source: 'admin' | 'carrier') {
  const shipment = findShipment(orderId);
  const order = findOrder(orderId);
  if (source === 'admin' && order.status === 'cancelled') throw unprocessable('Order is cancelled', 'ORDER_CANCELLED');
  const recordedAt = nowIso();
  const occurredAt = input.occurredAt ? new Date(input.occurredAt).toISOString() : recordedAt;
  const legal = canMoveShipment(shipment.status, input.status);
  if (source === 'admin' && !legal) {
    throw unprocessable(`Shipment cannot move from ${shipment.status} to ${input.status}`, 'INVALID_SHIPMENT_TRANSITION', {
      from: shipment.status,
      to: input.status,
      allowed: EVENT_STATUSES.filter((s) => canMoveShipment(shipment.status, s)),
    });
  }
  const stale = source === 'carrier' && !!shipment.lastEventAt && occurredAt < shipment.lastEventAt;
  const applied = legal && !stale;
  const description = input.description?.trim() || DEFAULT_DESCRIPTION[input.status];
  const location = input.location?.trim() || null;
  const eventId = source === 'carrier' ? newId('evt') : null;
  dispatch(
    shipmentEventRecorded({
      shipmentId: shipment.id,
      status: input.status,
      location,
      description,
      occurredAt,
      source,
      applied,
      externalEventId: eventId,
      recordedAt,
    }),
  );
  let orderAdvancedTo: OrderStatus[] = [];
  const target = ORDER_STATUS_FOR[input.status];
  if (applied && target) {
    orderAdvancedTo = advanceFromShipment(orderId, target, [description, location].filter(Boolean).join(' · '), recordedAt);
  }
  const shipmentStatus = applied ? input.status : shipment.status;
  return { status: applied ? 'processed' : 'recorded', applied, shipmentStatus, orderAdvancedTo, eventId };
}

/** Record a tracking event by hand (e.g. read off the courier's panel). */
export async function addShipmentEvent(orderId: string, input: ShipmentEventInput): Promise<ShipmentEventResult> {
  validateEvent(input);
  const { eventId: _e, ...result } = applyTrackingEvent(orderId, input, 'admin');
  return { result, shipment: await getShipment(orderId) };
}

/** Play the courier: the event goes through the lenient carrier path, like a webhook would. */
export async function simulateCourierEvent(orderId: string, input: ShipmentEventInput): Promise<SimulateResult> {
  validateEvent(input);
  const { eventId, ...result } = applyTrackingEvent(orderId, input, 'carrier');
  return { webhook: { received: true, eventId: eventId ?? '', ...result }, shipment: await getShipment(orderId) };
}
