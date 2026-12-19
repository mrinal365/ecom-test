/**
 * The store's data, held in Redux instead of a database. Tables are normalized
 * the way the backend's were (orders, order items, history, shipments, …), and
 * every change goes through one of the reducers below.
 *
 * Reducers stay pure: ids and timestamps are created by the services
 * (src/services) and passed in with the action. The services also enforce the
 * business rules before dispatching, so a reducer never sees an illegal change.
 */
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  Category,
  Coupon,
  OrderHistoryEntry,
  OrderItem,
  OrderStatus,
  Payment,
  Pricing,
  Address,
  ProductImage,
  ProductStatus,
  Role,
  Shipment,
  ShipmentEvent,
  ShipmentStatus,
  User,
  Variant,
} from '@/lib/types';

export interface UserRow extends User {
  city: string | null;
}

export type CategoryRow = Omit<Category, 'productCount' | 'children'>;

export interface ProductRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  brand: string | null;
  status: ProductStatus;
  categoryId: string | null;
  isFeatured: boolean;
  /** From ce_user_fe: its rating and review count. */
  ratingAverage: number;
  ratingCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ImageRow extends ProductImage {
  productId: string;
}

export interface OrderRow {
  id: string;
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  currency: string;
  contactEmail: string | null;
  contactPhone: string | null;
  couponId: string | null;
  couponCode: string | null;
  shippingAddress: Address;
  notes: string | null;
  trackingNumber: string | null;
  paymentMethod: string;
  paymentDueAt: string | null;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
  pricing: Pricing;
}

export interface OrderItemRow extends OrderItem {
  orderId: string;
}

export interface HistoryRow extends OrderHistoryEntry {
  orderId: string;
}

export interface ShipmentRow extends Omit<Shipment, 'events'> {
  orderId: string;
}

export interface ShipmentEventRow extends ShipmentEvent {
  shipmentId: string;
}

export interface RedemptionRow {
  couponId: string;
  userId: string;
  orderId: string;
}

export interface DbState {
  users: UserRow[];
  categories: CategoryRow[];
  products: ProductRow[];
  variants: Variant[];
  images: ImageRow[];
  orders: OrderRow[];
  orderItems: OrderItemRow[];
  history: HistoryRow[];
  payments: Payment[];
  shipments: ShipmentRow[];
  shipmentEvents: ShipmentEventRow[];
  coupons: Coupon[];
  redemptions: RedemptionRow[];
}

/** One step an order takes, with its history row. */
export interface OrderStep {
  from: OrderStatus;
  to: OrderStatus;
  note: string | null;
}

interface Actor {
  id: string;
  name: string;
  role: Role;
}

const emptyState: DbState = {
  users: [],
  categories: [],
  products: [],
  variants: [],
  images: [],
  orders: [],
  orderItems: [],
  history: [],
  payments: [],
  shipments: [],
  shipmentEvents: [],
  coupons: [],
  redemptions: [],
};

const byId = <T extends { id: string }>(rows: T[], id: string) => rows.find((r) => r.id === id);

/** Status columns stamped when an order enters a status (as in the backend). */
const STAMP: Partial<Record<OrderStatus, keyof OrderRow>> = {
  paid: 'paidAt',
  shipped: 'shippedAt',
  delivered: 'deliveredAt',
  cancelled: 'cancelledAt',
};

function applySteps(state: DbState, order: OrderRow, steps: OrderStep[], at: string, by: Actor | null) {
  for (const step of steps) {
    order.status = step.to;
    const col = STAMP[step.to];
    if (col) (order as unknown as Record<string, unknown>)[col] = at;
    state.history.push({ orderId: order.id, from: step.from, to: step.to, note: step.note, at, changedBy: by });
  }
  order.updatedAt = at;
}

const dbSlice = createSlice({
  name: 'db',
  initialState: emptyState,
  reducers: {
    /** Replace everything (first load from the seed, or "Reset demo data"). */
    dbLoaded: (_state, action: PayloadAction<DbState>) => action.payload,

    // ─── users ───
    userPatched: (state, action: PayloadAction<{ id: string; changes: Partial<UserRow> }>) => {
      const u = byId(state.users, action.payload.id);
      if (u) Object.assign(u, action.payload.changes);
    },
    userSignedIn: (state, action: PayloadAction<{ id: string; at: string }>) => {
      const u = byId(state.users, action.payload.id);
      if (u) u.lastLoginAt = action.payload.at;
    },

    // ─── categories ───
    categoryCreated: (state, action: PayloadAction<CategoryRow>) => {
      state.categories.push(action.payload);
    },
    categoryPatched: (state, action: PayloadAction<{ id: string; changes: Partial<CategoryRow> }>) => {
      const c = byId(state.categories, action.payload.id);
      if (c) Object.assign(c, action.payload.changes);
    },
    categoryRemoved: (state, action: PayloadAction<string>) => {
      state.categories = state.categories.filter((c) => c.id !== action.payload);
    },

    // ─── products ───
    productCreated: (state, action: PayloadAction<{ product: ProductRow; variants: Variant[]; images: ImageRow[] }>) => {
      state.products.push(action.payload.product);
      state.variants.push(...action.payload.variants);
      state.images.push(...action.payload.images);
    },
    productPatched: (state, action: PayloadAction<{ id: string; changes: Partial<ProductRow> }>) => {
      const p = byId(state.products, action.payload.id);
      if (p) Object.assign(p, action.payload.changes);
    },
    variantAdded: (state, action: PayloadAction<Variant>) => {
      state.variants.push(action.payload);
    },
    variantPatched: (state, action: PayloadAction<{ id: string; changes: Partial<Variant> }>) => {
      const v = byId(state.variants, action.payload.id);
      if (v) Object.assign(v, action.payload.changes);
    },
    imageAdded: (state, action: PayloadAction<ImageRow>) => {
      state.images.push(action.payload);
    },
    imageRemoved: (state, action: PayloadAction<string>) => {
      state.images = state.images.filter((i) => i.id !== action.payload);
    },

    // ─── coupons ───
    couponCreated: (state, action: PayloadAction<Coupon>) => {
      state.coupons.push(action.payload);
    },
    couponPatched: (state, action: PayloadAction<{ id: string; changes: Partial<Coupon> }>) => {
      const c = byId(state.coupons, action.payload.id);
      if (c) Object.assign(c, action.payload.changes);
    },
    couponRemoved: (state, action: PayloadAction<string>) => {
      state.coupons = state.coupons.filter((c) => c.id !== action.payload);
      state.redemptions = state.redemptions.filter((r) => r.couponId !== action.payload);
    },

    // ─── orders ───
    /** Moves an order through one or more legal steps, writing a history row for each. */
    orderAdvanced: (state, action: PayloadAction<{ orderId: string; steps: OrderStep[]; at: string; by: Actor | null }>) => {
      const { orderId, steps, at, by } = action.payload;
      const order = byId(state.orders, orderId);
      if (order) applySteps(state, order, steps, at, by);
    },

    /**
     * Cancels an order and undoes its side effects, like the backend's cancelLocked():
     * stock goes back, the coupon use is released, open payments fail and a paid one is refunded.
     */
    orderCancelled: (state, action: PayloadAction<{ orderId: string; reason: string | null; at: string; by: Actor | null }>) => {
      const { orderId, reason, at, by } = action.payload;
      const order = byId(state.orders, orderId);
      if (!order) return;
      for (const item of state.orderItems.filter((i) => i.orderId === orderId)) {
        const v = byId(state.variants, item.variantId);
        if (v) {
          v.stock += item.quantity;
          v.updatedAt = at;
        }
      }
      const released = state.redemptions.find((r) => r.orderId === orderId);
      if (released) {
        state.redemptions = state.redemptions.filter((r) => r.orderId !== orderId);
        const c = byId(state.coupons, released.couponId);
        if (c) c.usedCount = Math.max(0, c.usedCount - 1);
      }
      for (const p of state.payments.filter((p) => p.orderId === orderId)) {
        if (p.status === 'created') Object.assign(p, { status: 'failed', failureReason: 'ORDER_CANCELLED', updatedAt: at });
        else if (p.status === 'succeeded') Object.assign(p, { status: 'refunded', failureReason: 'ORDER_CANCELLED_REFUNDED', updatedAt: at });
      }
      order.cancelReason = reason;
      applySteps(state, order, [{ from: order.status, to: 'cancelled', note: reason }], at, by);
    },

    // ─── shipments ───
    shipmentCreated: (state, action: PayloadAction<{ shipment: ShipmentRow; event: ShipmentEventRow }>) => {
      state.shipments.push(action.payload.shipment);
      state.shipmentEvents.push(action.payload.event);
      const order = byId(state.orders, action.payload.shipment.orderId);
      if (order) order.trackingNumber = action.payload.shipment.trackingNumber;
    },
    shipmentDetailsChanged: (
      state,
      action: PayloadAction<{ shipmentId: string; changes: Partial<ShipmentRow>; event: ShipmentEventRow }>,
    ) => {
      const s = byId(state.shipments, action.payload.shipmentId);
      if (!s) return;
      Object.assign(s, action.payload.changes);
      state.shipmentEvents.push(action.payload.event);
      const order = byId(state.orders, s.orderId);
      if (order && action.payload.changes.trackingNumber) order.trackingNumber = action.payload.changes.trackingNumber;
    },
    /** Records a tracking event; when `applied`, the shipment moves to its status. */
    shipmentEventRecorded: (state, action: PayloadAction<ShipmentEventRow>) => {
      const e = action.payload;
      state.shipmentEvents.push(e);
      if (!e.applied) return;
      const s = byId(state.shipments, e.shipmentId);
      if (!s) return;
      s.status = e.status as ShipmentStatus;
      s.lastEventAt = e.occurredAt;
      s.updatedAt = e.recordedAt;
      if (e.status === 'picked_up' && !s.pickedUpAt) s.pickedUpAt = e.occurredAt;
      if (e.status === 'delivered') s.deliveredAt = e.occurredAt;
    },
  },
});

export const {
  dbLoaded,
  userPatched,
  userSignedIn,
  categoryCreated,
  categoryPatched,
  categoryRemoved,
  productCreated,
  productPatched,
  variantAdded,
  variantPatched,
  imageAdded,
  imageRemoved,
  couponCreated,
  couponPatched,
  couponRemoved,
  orderAdvanced,
  orderCancelled,
  shipmentCreated,
  shipmentDetailsChanged,
  shipmentEventRecorded,
} = dbSlice.actions;

export default dbSlice.reducer;
