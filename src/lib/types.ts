/**
 * Shapes returned by the ecommerce backend (see backend/docs, section "Objects").
 * Money is always an integer number of paise (₹1 = 100).
 */

export type Paise = number;

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface Paginated<T> {
  data: T[];
  meta: PageMeta;
}

// ─── users ───
export type Role = 'customer' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: Role;
  avatarUrl: string | null;
  emailVerified: boolean;
  hasPassword: boolean;
  authProviders: string[];
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  refreshToken: string;
  refreshTokenExpiresAt: string;
}

export interface AuthSession {
  user: User;
  tokens: AuthTokens;
}

// ─── dashboard ───
export interface DashboardStats {
  currency: string;
  revenue: {
    today: Paise;
    last7Days: Paise;
    last30Days: Paise;
    allTime: Paise;
    paidOrders: number;
    averageOrderValue: Paise;
  };
  ordersByStatus: Partial<Record<OrderStatus, number>>;
  customers: { total: number; newLast30Days: number };
  dailySales: { date: string; revenue: Paise; orders: number }[];
  topProducts: { productId: string; productName: string; unitsSold: number; revenue: Paise }[];
  lowStock: {
    threshold: number;
    variants: { id: string; sku: string; name: string; stock: number; productId: string; productName: string }[];
  };
}

// ─── orders ───
export type OrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'processing'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export interface Address {
  label?: string | null;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface Pricing {
  subtotal: Paise;
  discount: Paise;
  shippingFee: Paise;
  tax: Paise;
  total: Paise;
  currency: string;
}

export interface OrderActions {
  canPay: boolean;
  canCancel: boolean;
  nextStatuses: OrderStatus[];
}

export interface OrderSummary {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  currency: string;
  contactEmail: string | null;
  contactPhone: string | null;
  couponCode: string | null;
  shippingAddress: Address;
  notes: string | null;
  trackingNumber: string | null;
  paymentDueAt: string | null;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
  customer?: { id: string; name: string; email: string };
  itemCount?: number;
  preview?: { imageUrl: string | null; quantity: number; productName: string; variantName: string }[];
  pricing: Pricing;
  actions: OrderActions;
}

export interface OrderItem {
  id: string;
  productId: string;
  variantId: string;
  productName: string;
  variantName: string;
  sku: string;
  imageUrl: string | null;
  unitPrice: Paise;
  quantity: number;
  lineTotal: Paise;
}

export interface OrderHistoryEntry {
  from: OrderStatus | null;
  to: OrderStatus;
  note: string | null;
  at: string;
  changedBy: { id: string; name: string; role: Role } | null;
}

export interface Payment {
  id: string;
  orderId: string;
  provider: string;
  providerPaymentId: string;
  amount: Paise;
  currency: string;
  status: 'created' | 'succeeded' | 'failed' | 'refunded';
  failureReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderDetail extends OrderSummary {
  userId: string;
  items: OrderItem[];
  history: OrderHistoryEntry[];
  payments: Payment[];
  shipment: Shipment | null;
}

// ─── shipments ───
export type ShipmentStatus =
  | 'label_created'
  | 'picked_up'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivery_failed'
  | 'delivered';

export interface ShipmentEvent {
  status: ShipmentStatus;
  location: string | null;
  description: string | null;
  occurredAt: string;
  source: 'admin' | 'carrier' | 'system';
  applied: boolean;
  externalEventId: string | null;
  recordedAt: string;
}

export interface Shipment {
  id: string;
  carrier: string;
  carrierName: string;
  trackingNumber: string;
  trackingUrl: string | null;
  status: ShipmentStatus;
  estimatedDeliveryAt: string | null;
  lastEventAt: string | null;
  pickedUpAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
  events?: ShipmentEvent[];
}

export interface Carrier {
  code: string;
  name: string;
}

// ─── catalog ───
export type ProductStatus = 'draft' | 'active' | 'archived';

export interface ProductSummary {
  id: string;
  name: string;
  slug: string;
  brand: string | null;
  status: ProductStatus;
  isFeatured: boolean;
  category: { id: string; name: string; slug: string } | null;
  price: { min: Paise; max: Paise; currency: string };
  compareAtPrice: Paise | null;
  inStock: boolean;
  totalStock: number;
  variantCount: number;
  rating: { average: number; count: number };
  thumbnail: { url: string; alt: string | null } | null;
  createdAt: string;
  updatedAt: string;
}

export interface Variant {
  id: string;
  productId: string;
  sku: string;
  name: string;
  attributes: Record<string, string | number | boolean>;
  price: Paise;
  compareAtPrice: Paise | null;
  stock: number;
  isActive: boolean;
  inStock?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductImage {
  id: string;
  url: string;
  alt: string | null;
  position: number;
}

export interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  brand: string | null;
  status: ProductStatus;
  categoryId: string | null;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
  category: { id: string; name: string; slug: string } | null;
  price: { min: Paise; max: Paise; currency: string };
  inStock: boolean;
  totalStock: number;
  rating: { average: number; count: number };
  images: ProductImage[];
  variants: Variant[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  productCount: number;
  children?: Category[];
}

// ─── coupons ───
export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  type: 'percentage' | 'fixed';
  value: number;
  minOrderAmount: Paise;
  maxDiscount: Paise | null;
  usageLimit: number | null;
  perUserLimit: number;
  usedCount: number;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
