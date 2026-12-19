/**
 * Builds the objects the screens show (the shapes in lib/types.ts) from the
 * normalized Redux tables, the way the backend's DTOs were built from SQL rows.
 */
import { canTransition, CURRENCY, LOW_STOCK_THRESHOLD, nextStatusesFor, PURCHASED_STATUSES } from '@/lib/rules';
import type {
  Category,
  DashboardStats,
  OrderDetail,
  OrderSummary,
  PageMeta,
  Paginated,
  ProductDetail,
  ProductSummary,
  Shipment,
  User,
} from '@/lib/types';
import type { DbState, OrderRow, ProductRow, ShipmentRow, UserRow } from './slices/dbSlice';

// ─── paging ───

export function paginate<T>(rows: T[], page = 1, limit = 20): Paginated<T> {
  const safeLimit = Math.min(100, Math.max(1, Math.floor(limit)));
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const current = Math.max(1, Math.floor(page));
  const meta: PageMeta = {
    page: current,
    limit: safeLimit,
    total,
    totalPages,
    hasNextPage: current < totalPages,
    hasPrevPage: current > 1,
  };
  return { data: rows.slice((current - 1) * safeLimit, current * safeLimit), meta };
}

// ─── users ───

export function toUser(u: UserRow): User {
  const { city: _city, ...user } = u;
  return user;
}

// ─── catalog ───

function categoryRef(db: DbState, id: string | null) {
  const c = id ? db.categories.find((x) => x.id === id) : undefined;
  return c ? { id: c.id, name: c.name, slug: c.slug } : null;
}

function priceAndStock(db: DbState, productId: string) {
  const all = db.variants.filter((v) => v.productId === productId);
  const active = all.filter((v) => v.isActive);
  const priced = active.length ? active : all;
  const prices = priced.map((v) => v.price);
  const totalStock = active.reduce((s, v) => s + v.stock, 0);
  const compare = priced.map((v) => v.compareAtPrice).filter((c): c is number => c != null);
  return {
    price: { min: prices.length ? Math.min(...prices) : 0, max: prices.length ? Math.max(...prices) : 0, currency: CURRENCY },
    compareAtPrice: compare.length ? Math.min(...compare) : null,
    totalStock,
    inStock: totalStock > 0,
    variantCount: active.length,
  };
}

const imagesOf = (db: DbState, productId: string) =>
  db.images.filter((i) => i.productId === productId).sort((a, b) => a.position - b.position);

export function toProductSummary(db: DbState, p: ProductRow): ProductSummary {
  const ps = priceAndStock(db, p.id);
  const first = imagesOf(db, p.id)[0];
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    brand: p.brand,
    status: p.status,
    isFeatured: p.isFeatured,
    category: categoryRef(db, p.categoryId),
    price: ps.price,
    compareAtPrice: ps.compareAtPrice,
    inStock: ps.inStock,
    totalStock: ps.totalStock,
    variantCount: ps.variantCount,
    rating: { average: p.ratingAverage, count: p.ratingCount },
    thumbnail: first ? { url: first.url, alt: first.alt } : null,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

export function toProductDetail(db: DbState, p: ProductRow): ProductDetail {
  const ps = priceAndStock(db, p.id);
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    brand: p.brand,
    status: p.status,
    categoryId: p.categoryId,
    isFeatured: p.isFeatured,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    category: categoryRef(db, p.categoryId),
    price: ps.price,
    inStock: ps.inStock,
    totalStock: ps.totalStock,
    rating: { average: p.ratingAverage, count: p.ratingCount },
    images: imagesOf(db, p.id).map(({ productId: _p, ...img }) => img),
    variants: db.variants
      .filter((v) => v.productId === p.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((v) => ({ ...v, inStock: v.stock > 0 })),
  };
}

export function toCategory(db: DbState, id: string): Category {
  const c = db.categories.find((x) => x.id === id)!;
  return { ...c, productCount: db.products.filter((p) => p.categoryId === id && p.status !== 'archived').length };
}

// ─── orders ───

function customerOf(db: DbState, o: OrderRow) {
  const u = db.users.find((x) => x.id === o.userId);
  return u ? { id: u.id, name: u.name, email: u.email } : undefined;
}

export function toOrderSummary(db: DbState, o: OrderRow, now = Date.now()): OrderSummary {
  const items = db.orderItems.filter((i) => i.orderId === o.id);
  const { userId: _u, couponId: _c, paymentMethod: _p, ...rest } = o;
  return {
    ...rest,
    customer: customerOf(db, o),
    itemCount: items.reduce((s, i) => s + i.quantity, 0),
    preview: [...items]
      .sort((a, b) => b.lineTotal - a.lineTotal)
      .slice(0, 3)
      .map((i) => ({ imageUrl: i.imageUrl, quantity: i.quantity, productName: i.productName, variantName: i.variantName })),
    actions: {
      canPay: o.status === 'pending_payment' && !!o.paymentDueAt && new Date(o.paymentDueAt).getTime() > now,
      canCancel: canTransition(o.status, 'cancelled'),
      nextStatuses: nextStatusesFor(o.status),
    },
  };
}

export function toShipment(db: DbState, s: ShipmentRow, withEvents: boolean): Shipment {
  const { orderId: _o, ...rest } = s;
  if (!withEvents) return rest;
  const events = db.shipmentEvents
    .map((e, i) => ({ e, i }))
    .filter(({ e }) => e.shipmentId === s.id)
    // Newest first, like the backend (occurred_at DESC, then insertion order DESC).
    .sort((a, b) => b.e.occurredAt.localeCompare(a.e.occurredAt) || b.i - a.i)
    .map(({ e: { shipmentId: _s, ...e } }) => e);
  return { ...rest, events };
}

export function toOrderDetail(db: DbState, o: OrderRow): OrderDetail {
  const shipment = db.shipments.find((s) => s.orderId === o.id);
  return {
    ...toOrderSummary(db, o),
    userId: o.userId,
    items: db.orderItems
      .filter((i) => i.orderId === o.id)
      .sort((a, b) => a.productName.localeCompare(b.productName) || a.variantName.localeCompare(b.variantName))
      .map(({ orderId: _o, ...i }) => i),
    history: db.history.filter((h) => h.orderId === o.id).map(({ orderId: _o, ...h }) => h),
    payments: db.payments.filter((p) => p.orderId === o.id),
    shipment: shipment ? toShipment(db, shipment, false) : null,
  };
}

// ─── dashboard (backend admin.service / admin.repository) ───

const localDay = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function dashboardStats(db: DbState, days: number, now = Date.now()): DashboardStats {
  const purchased = db.orders.filter((o) => PURCHASED_STATUSES.includes(o.status));
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const paidSince = (ms: number) =>
    purchased.filter((o) => o.paidAt && new Date(o.paidAt).getTime() >= ms).reduce((s, o) => s + o.pricing.total, 0);
  const allTime = purchased.reduce((s, o) => s + o.pricing.total, 0);

  const ordersByStatus: DashboardStats['ordersByStatus'] = {};
  for (const o of db.orders) ordersByStatus[o.status] = (ordersByStatus[o.status] ?? 0) + 1;

  const customers = db.users.filter((u) => u.role === 'customer');

  const dailySales: DashboardStats['dailySales'] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(startOfToday);
    d.setDate(d.getDate() - i);
    const key = localDay(d.toISOString());
    const onDay = purchased.filter((o) => o.paidAt && localDay(o.paidAt) === key);
    dailySales.push({ date: key, revenue: onDay.reduce((s, o) => s + o.pricing.total, 0), orders: onDay.length });
  }

  const purchasedIds = new Set(purchased.map((o) => o.id));
  const byProduct = new Map<string, { productId: string; productName: string; unitsSold: number; revenue: number }>();
  for (const i of db.orderItems) {
    if (!purchasedIds.has(i.orderId)) continue;
    const row = byProduct.get(i.productId) ?? { productId: i.productId, productName: i.productName, unitsSold: 0, revenue: 0 };
    row.unitsSold += i.quantity;
    row.revenue += i.lineTotal;
    byProduct.set(i.productId, row);
  }

  const lowStock = db.variants
    .filter((v) => v.isActive && v.stock <= LOW_STOCK_THRESHOLD)
    .map((v) => {
      const p = db.products.find((x) => x.id === v.productId);
      return p && p.status !== 'archived'
        ? { id: v.id, sku: v.sku, name: v.name, stock: v.stock, productId: p.id, productName: p.name }
        : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 20);

  return {
    currency: CURRENCY,
    revenue: {
      today: paidSince(startOfToday.getTime()),
      last7Days: paidSince(now - 7 * 86_400_000),
      last30Days: paidSince(now - 30 * 86_400_000),
      allTime,
      paidOrders: purchased.length,
      averageOrderValue: purchased.length ? Math.round(allTime / purchased.length) : 0,
    },
    ordersByStatus,
    customers: {
      total: customers.length,
      newLast30Days: customers.filter((u) => new Date(u.createdAt).getTime() >= now - 30 * 86_400_000).length,
    },
    dailySales,
    topProducts: [...byProduct.values()].sort((a, b) => b.unitsSold - a.unitsSold || b.revenue - a.revenue).slice(0, 5),
    lowStock: { threshold: LOW_STOCK_THRESHOLD, variants: lowStock },
  };
}
