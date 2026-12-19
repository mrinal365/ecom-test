/**
 * The dashboard's starting data, built from ce_user_fe.
 *
 * Taken from ce_user_fe as-is (./catalog.ts is a verbatim copy of its products file):
 *   - the 20 products: names, descriptions, prices, images, ratings and review counts
 *   - the 3 categories (Crochet Florals, Home & Living, Candles & Festive)
 *   - order numbers in its EH-#### format, its 4 payment methods and their labels
 *   - its checkout pricing: ₹79 shipping, free from ₹999, no tax
 *
 * ce_user_fe keeps no orders, customers, coupons or stock levels (orders exist only in a
 * shopper's browser after checkout), so those are written out below as fixed records:
 * every order lists its customer, products, payment method and status explicitly, and
 * its totals are computed from the catalog prices with ce_user_fe's pricing rule.
 * Nothing here is random, so the dashboard shows the same data on every reset.
 *
 * Dates are relative ("N days ago at HH:MM"), so "today" and "last 7 days" stay meaningful.
 */
import { ALL_CATALOG_PRODUCTS, type ProductItem } from './catalog';
import { DEFAULT_DESCRIPTION, carrierName, FULFILMENT_PATH, parsePrice, priceBreakdown, slugify } from '@/lib/rules';
import type { Address, Coupon, OrderStatus, Payment, ShipmentStatus, Variant } from '@/lib/types';
import type {
  CategoryRow,
  DbState,
  HistoryRow,
  ImageRow,
  OrderItemRow,
  OrderRow,
  ProductRow,
  RedemptionRow,
  ShipmentEventRow,
  ShipmentRow,
  UserRow,
} from '@/store/slices/dbSlice';

// ─── the sign-in account ───

export const ADMIN_ID = 'u-aman';
export const ADMIN_CREDENTIALS = { email: 'aman@google.com', password: 'aman123' };

// ─── ce_user_fe vocabulary ───

/** ce_user_fe's checkout payment methods (id → label shown to shoppers). */
export const PAYMENT_METHOD_LABEL: Record<PaymentId, string> = {
  upi: 'UPI (GPay / PhonePe / Paytm)',
  card: 'Credit / Debit Card',
  netbanking: 'Net Banking',
  cod: 'Cash on Delivery (COD)',
};
type PaymentId = 'upi' | 'card' | 'netbanking' | 'cod';

/** ce_user_fe's category filter (ProductsListClient), in its order. */
const CATEGORIES: { slug: string; name: string; description: string }[] = [
  { slug: 'florals', name: 'Crochet Florals', description: 'Hand-crocheted bouquets, single stems and floral charms that never wilt.' },
  { slug: 'home', name: 'Home & Living', description: 'Cushions, coasters, torans, plushies and baby knits for the home.' },
  { slug: 'candles', name: 'Candles & Festive', description: 'Soy wax candles, brass diyas and festive torans.' },
];

/** Units on hand per product. ce_user_fe shows no stock, so these are set here. */
const STOCK: Record<string, number> = {
  'edit-1': 14,
  'edit-2': 22,
  'edit-3': 9,
  'edit-4': 31,
  'edit-5': 12,
  'edit-6': 2,
  'edit-7': 18,
  'edit-8': 0,
  'edit-9': 16,
  'edit-10': 11,
  'bs-1': 7,
  'bs-2': 10,
  'bs-3': 25,
  'bs-4': 3,
  'bs-5': 13,
  'bs-6': 48,
  'bs-7': 27,
  'bs-8': 35,
  'bs-9': 40,
  'bs-10': 4,
};

// ─── customers ───

interface CustomerSeed {
  key: string;
  name: string;
  phone: string;
  joinedDaysAgo: number;
  address: Omit<Address, 'fullName' | 'phone' | 'country'>;
}

const CUSTOMERS: CustomerSeed[] = [
  { key: 'priya', name: 'Priya Sharma', phone: '+919845012034', joinedDaysAgo: 96, address: { line1: '14, 2nd Cross, Indiranagar', city: 'Bengaluru', state: 'Karnataka', postalCode: '560038' } },
  { key: 'rahul', name: 'Rahul Verma', phone: '+919820145566', joinedDaysAgo: 88, address: { line1: '302, Sea Breeze, Carter Road, Bandra West', city: 'Mumbai', state: 'Maharashtra', postalCode: '400050' } },
  { key: 'ananya', name: 'Ananya Iyer', phone: '+919884023317', joinedDaysAgo: 80, address: { line1: '7, Venkatnarayana Road, T. Nagar', city: 'Chennai', state: 'Tamil Nadu', postalCode: '600017' } },
  { key: 'kavya', name: 'Kavya Reddy', phone: '+919849077120', joinedDaysAgo: 74, address: { line1: 'Plot 21, Road No. 12, Banjara Hills', city: 'Hyderabad', state: 'Telangana', postalCode: '500034' } },
  { key: 'arjun', name: 'Arjun Mehta', phone: '+919822310458', joinedDaysAgo: 70, address: { line1: 'B-4, Kumar Park, Koregaon Park', city: 'Pune', state: 'Maharashtra', postalCode: '411001' } },
  { key: 'meera', name: 'Meera Nair', phone: '+919847166290', joinedDaysAgo: 66, address: { line1: 'Ashirvad, Panampilly Nagar', city: 'Kochi', state: 'Kerala', postalCode: '682036' } },
  { key: 'rohan', name: 'Rohan Das', phone: '+919831245781', joinedDaysAgo: 61, address: { line1: '18/2, Lake Place, Ballygunge', city: 'Kolkata', state: 'West Bengal', postalCode: '700029' } },
  { key: 'sneha', name: 'Sneha Kulkarni', phone: '+919880412265', joinedDaysAgo: 55, address: { line1: '1180, Kalidasa Road, VV Mohalla', city: 'Mysuru', state: 'Karnataka', postalCode: '570002' } },
  { key: 'vikram', name: 'Vikram Singh', phone: '+919829054412', joinedDaysAgo: 50, address: { line1: 'C-32, Bhagat Singh Marg, C-Scheme', city: 'Jaipur', state: 'Rajasthan', postalCode: '302001' } },
  { key: 'ishita', name: 'Ishita Bose', phone: '+919836720094', joinedDaysAgo: 45, address: { line1: '5A, Hindusthan Park, Gariahat', city: 'Kolkata', state: 'West Bengal', postalCode: '700029' } },
  { key: 'neha', name: 'Neha Kapoor', phone: '+919811309876', joinedDaysAgo: 40, address: { line1: 'E-118, Greater Kailash II', city: 'New Delhi', state: 'Delhi', postalCode: '110048' } },
  { key: 'tanvi', name: 'Tanvi Joshi', phone: '+919825061743', joinedDaysAgo: 12, address: { line1: '9, Sundarvan Society, Satellite', city: 'Ahmedabad', state: 'Gujarat', postalCode: '380015' } },
  { key: 'karan', name: 'Karan Malhotra', phone: '+919810527731', joinedDaysAgo: 9, address: { line1: 'A-21, Rajouri Garden', city: 'New Delhi', state: 'Delhi', postalCode: '110027' } },
  { key: 'aditya', name: 'Aditya Rao', phone: '+919845560218', joinedDaysAgo: 2, address: { line1: '42, 8th Main, Jayanagar 4th Block', city: 'Bengaluru', state: 'Karnataka', postalCode: '560011' } },
  { key: 'zoya', name: 'Zoya Ahmed', phone: '+919838014467', joinedDaysAgo: 1, address: { line1: '3, Ashok Marg, Hazratganj', city: 'Lucknow', state: 'Uttar Pradesh', postalCode: '226001' } },
];

// ─── coupons ───

interface CouponSeed {
  code: string;
  description: string;
  type: 'percentage' | 'fixed';
  value: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  usageLimit: number | null;
  perUserLimit: number;
  startsDaysAgo: number | null;
  expiresInDays: number | null;
  isActive: boolean;
}

const COUPONS: CouponSeed[] = [
  { code: 'WELCOME10', description: '10% off a first order of ₹999 or more, up to ₹200', type: 'percentage', value: 10, minOrderAmount: 999_00, maxDiscount: 200_00, usageLimit: null, perUserLimit: 1, startsDaysAgo: 90, expiresInDays: null, isActive: true },
  { code: 'FESTIVE150', description: '₹150 off orders of ₹1,500 or more', type: 'fixed', value: 150_00, minOrderAmount: 1500_00, maxDiscount: null, usageLimit: 200, perUserLimit: 2, startsDaysAgo: 45, expiresInDays: 30, isActive: true },
  { code: 'DIWALI20', description: '20% off the Diwali collection, up to ₹400', type: 'percentage', value: 20, minOrderAmount: 1200_00, maxDiscount: 400_00, usageLimit: 100, perUserLimit: 1, startsDaysAgo: 75, expiresInDays: -40, isActive: false },
];

// ─── orders ───

type Courier = [carrier: string, trackingNumber: string];

interface OrderSeed {
  n: number;
  /** Placed this many days ago, at this local time. */
  ago: number;
  at: string;
  customer: string;
  items: [productId: string, quantity: number][];
  pay: PaymentId;
  status: OrderStatus;
  coupon?: string;
  /** Courier tracking attached (option B). Without it the order was moved by hand (option A). */
  courier?: Courier;
  /** For cancelled orders: the status it was cancelled from, and why. */
  cancelledFrom?: OrderStatus;
  cancelReason?: string;
}

const ORDERS: OrderSeed[] = [
  { n: 1101, ago: 44, at: '10:12', customer: 'priya', items: [['edit-1', 1]], pay: 'upi', status: 'delivered', courier: ['delhivery', 'DL4417238801'] },
  { n: 1102, ago: 43, at: '19:40', customer: 'rahul', items: [['bs-6', 2], ['bs-9', 1]], pay: 'card', status: 'delivered', courier: ['bluedart', 'BD70315524IN'] },
  { n: 1103, ago: 41, at: '13:05', customer: 'ananya', items: [['bs-1', 1]], pay: 'netbanking', status: 'delivered', courier: ['dtdc', 'D20877314'] },
  { n: 1104, ago: 40, at: '21:18', customer: 'kavya', items: [['edit-5', 1]], pay: 'upi', status: 'delivered' },
  { n: 1105, ago: 38, at: '11:47', customer: 'arjun', items: [['bs-3', 1], ['edit-7', 1]], pay: 'cod', status: 'delivered', courier: ['delhivery', 'DL4417290035'] },
  { n: 1106, ago: 36, at: '16:30', customer: 'meera', items: [['bs-5', 1], ['bs-7', 1]], pay: 'upi', status: 'cancelled', cancelledFrom: 'paid', cancelReason: 'Customer asked to cancel; ordered the wrong colour' },
  { n: 1107, ago: 35, at: '09:55', customer: 'rohan', items: [['edit-9', 1]], pay: 'card', status: 'delivered', courier: ['xpressbees', 'XB1452098871'] },
  { n: 1108, ago: 33, at: '18:22', customer: 'sneha', items: [['bs-2', 1]], pay: 'upi', status: 'delivered', coupon: 'WELCOME10', courier: ['delhivery', 'DL4417352210'] },
  { n: 1109, ago: 31, at: '12:40', customer: 'vikram', items: [['edit-4', 2]], pay: 'netbanking', status: 'delivered' },
  { n: 1110, ago: 30, at: '20:05', customer: 'priya', items: [['edit-10', 1], ['bs-8', 1]], pay: 'upi', status: 'delivered', courier: ['bluedart', 'BD70318840IN'] },
  { n: 1111, ago: 28, at: '15:15', customer: 'ishita', items: [['bs-4', 1]], pay: 'card', status: 'delivered', coupon: 'FESTIVE150', courier: ['delhivery', 'DL4417401167'] },
  { n: 1112, ago: 27, at: '10:30', customer: 'rahul', items: [['edit-3', 1]], pay: 'upi', status: 'cancelled', cancelledFrom: 'pending_payment', cancelReason: 'Payment window expired' },
  { n: 1113, ago: 25, at: '17:48', customer: 'neha', items: [['edit-2', 1], ['bs-6', 1]], pay: 'cod', status: 'delivered', courier: ['ecom_express', 'EE8830214470'] },
  { n: 1114, ago: 24, at: '22:10', customer: 'ananya', items: [['edit-6', 1]], pay: 'upi', status: 'delivered', courier: ['dtdc', 'D20877902'] },
  { n: 1115, ago: 22, at: '08:50', customer: 'kavya', items: [['bs-9', 3]], pay: 'upi', status: 'delivered' },
  { n: 1116, ago: 21, at: '14:25', customer: 'arjun', items: [['bs-10', 1]], pay: 'card', status: 'delivered', courier: ['bluedart', 'BD70322191IN'] },
  { n: 1117, ago: 19, at: '19:02', customer: 'meera', items: [['edit-1', 1], ['edit-10', 1]], pay: 'netbanking', status: 'delivered', coupon: 'FESTIVE150', courier: ['delhivery', 'DL4417466503'] },
  { n: 1118, ago: 18, at: '11:11', customer: 'rohan', items: [['edit-8', 2]], pay: 'upi', status: 'delivered', courier: ['xpressbees', 'XB1452133904'] },
  { n: 1119, ago: 16, at: '16:44', customer: 'sneha', items: [['bs-1', 1], ['edit-3', 1]], pay: 'upi', status: 'delivered', courier: ['delhivery', 'DL4417510082'] },
  { n: 1120, ago: 15, at: '13:37', customer: 'vikram', items: [['edit-7', 1]], pay: 'cod', status: 'cancelled', cancelledFrom: 'processing', cancelReason: 'Address could not be confirmed with the customer' },
  { n: 1121, ago: 13, at: '20:20', customer: 'ishita', items: [['bs-5', 1]], pay: 'upi', status: 'delivered', courier: ['bluedart', 'BD70326617IN'] },
  { n: 1122, ago: 12, at: '10:05', customer: 'neha', items: [['bs-2', 1], ['bs-6', 1]], pay: 'card', status: 'delivered', courier: ['dtdc', 'D20878455'] },
  { n: 1123, ago: 10, at: '18:55', customer: 'tanvi', items: [['edit-5', 1], ['edit-4', 1]], pay: 'upi', status: 'delivered', coupon: 'WELCOME10', courier: ['delhivery', 'DL4417583349'] },
  { n: 1124, ago: 9, at: '12:15', customer: 'priya', items: [['bs-4', 1]], pay: 'netbanking', status: 'out_for_delivery', courier: ['delhivery', 'DL4417601128'] },
  { n: 1125, ago: 8, at: '21:40', customer: 'karan', items: [['edit-9', 1], ['bs-7', 1]], pay: 'upi', status: 'shipped', courier: ['bluedart', 'BD70329073IN'] },
  { n: 1126, ago: 7, at: '09:30', customer: 'ananya', items: [['bs-3', 2]], pay: 'upi', status: 'shipped' },
  { n: 1127, ago: 6, at: '15:50', customer: 'rahul', items: [['edit-6', 1]], pay: 'card', status: 'shipped', courier: ['xpressbees', 'XB1452170336'] },
  { n: 1128, ago: 5, at: '11:20', customer: 'tanvi', items: [['bs-10', 1], ['edit-8', 1]], pay: 'upi', status: 'out_for_delivery', courier: ['dtdc', 'D20879012'] },
  { n: 1129, ago: 4, at: '19:10', customer: 'karan', items: [['edit-2', 1]], pay: 'cod', status: 'processing', courier: ['delhivery', 'DL4417655470'] },
  { n: 1130, ago: 3, at: '14:00', customer: 'meera', items: [['bs-1', 1]], pay: 'upi', status: 'processing' },
  { n: 1131, ago: 3, at: '20:45', customer: 'kavya', items: [['bs-8', 2], ['bs-9', 1]], pay: 'upi', status: 'processing' },
  { n: 1132, ago: 2, at: '10:40', customer: 'arjun', items: [['edit-10', 1]], pay: 'card', status: 'paid' },
  { n: 1133, ago: 1, at: '16:05', customer: 'aditya', items: [['bs-5', 1], ['bs-6', 1]], pay: 'upi', status: 'paid' },
  { n: 1134, ago: 0, at: '08:20', customer: 'sneha', items: [['edit-1', 1]], pay: 'netbanking', status: 'paid' },
  { n: 1135, ago: 0, at: '09:15', customer: 'aditya', items: [['edit-3', 1]], pay: 'upi', status: 'pending_payment' },
  { n: 1136, ago: 0, at: '11:00', customer: 'neha', items: [['bs-2', 1]], pay: 'card', status: 'pending_payment' },
];

// ─── build ───

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Payment window for unpaid orders (the backend's default). */
const PAYMENT_WINDOW_MS = 30 * 60_000;

/**
 * How long after the previous step each status is reached. The last step is
 * clamped to "a few minutes ago" so nothing lands in the future.
 */
const STEP_DELAY: Partial<Record<OrderStatus, number>> = {
  paid: 4 * 60_000,
  processing: 20 * HOUR,
  shipped: 26 * HOUR,
  out_for_delivery: 46 * HOUR,
  delivered: 7 * HOUR,
};

export function buildSeed(now = Date.now()): DbState {
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const daysAgo = (n: number, hhmm = '10:00') => {
    const [h, m] = hhmm.split(':').map(Number);
    return startOfToday.getTime() - n * DAY + h * HOUR + m * 60_000;
  };
  const iso = (t: number) => new Date(Math.min(t, now - 5 * 60_000)).toISOString();
  const catalogCreated = iso(daysAgo(120));

  // users
  const admin: UserRow = {
    id: ADMIN_ID,
    email: ADMIN_CREDENTIALS.email,
    name: 'Aman',
    phone: null,
    role: 'admin',
    avatarUrl: null,
    emailVerified: true,
    hasPassword: true,
    authProviders: ['password'],
    isActive: true,
    lastLoginAt: null,
    createdAt: iso(daysAgo(120)),
    updatedAt: iso(daysAgo(120)),
    city: null,
  };
  const users: UserRow[] = [
    admin,
    ...CUSTOMERS.map((c) => ({
      id: `u-${c.key}`,
      email: `${c.key}.${c.name.split(' ')[1].toLowerCase()}@example.com`,
      name: c.name,
      phone: c.phone,
      role: 'customer' as const,
      avatarUrl: null,
      emailVerified: true,
      hasPassword: true,
      authProviders: ['password'],
      isActive: true,
      lastLoginAt: null,
      createdAt: iso(daysAgo(c.joinedDaysAgo, '09:00')),
      updatedAt: iso(daysAgo(c.joinedDaysAgo, '09:00')),
      city: c.address.city,
    })),
  ];
  const customerByKey = new Map(CUSTOMERS.map((c) => [c.key, c]));

  // catalog
  const categories: CategoryRow[] = CATEGORIES.map((c, i) => ({
    id: `cat-${c.slug}`,
    name: c.name,
    slug: c.slug,
    description: c.description,
    imageUrl: null,
    parentId: null,
    sortOrder: i,
    isActive: true,
    createdAt: catalogCreated,
    updatedAt: catalogCreated,
  }));

  const featured = (p: ProductItem) => p.id.startsWith('edit-'); // ce_user_fe's "This Week's Edit"
  const products: ProductRow[] = ALL_CATALOG_PRODUCTS.map((p) => ({
    id: p.id,
    name: p.name,
    slug: slugify(p.name),
    description: [p.description, `Materials: ${p.materials}`, `Size: ${p.dimensions}`, `Care: ${p.care}`].join('\n\n'),
    brand: 'Everything Homemadee',
    status: 'active',
    categoryId: `cat-${p.category}`,
    isFeatured: featured(p),
    ratingAverage: Number(p.rating),
    ratingCount: p.reviews,
    createdAt: catalogCreated,
    updatedAt: catalogCreated,
  }));
  const variants: Variant[] = ALL_CATALOG_PRODUCTS.map((p) => ({
    id: `v-${p.id}`,
    productId: p.id,
    sku: `EH-${p.id.toUpperCase()}`,
    name: p.badge ?? 'Standard',
    attributes: { craft: p.craft },
    price: parsePrice(p.price),
    compareAtPrice: null,
    stock: STOCK[p.id] ?? 0,
    isActive: true,
    createdAt: catalogCreated,
    updatedAt: catalogCreated,
  }));
  const images: ImageRow[] = ALL_CATALOG_PRODUCTS.map((p) => ({
    id: `img-${p.id}`,
    productId: p.id,
    url: p.image,
    alt: p.name,
    position: 0,
  }));
  const productById = new Map(ALL_CATALOG_PRODUCTS.map((p) => [p.id, p]));
  const variantByProduct = new Map(variants.map((v) => [v.productId, v]));

  // coupons
  const coupons: Coupon[] = COUPONS.map((c) => ({
    id: `cp-${c.code.toLowerCase()}`,
    code: c.code,
    description: c.description,
    type: c.type,
    value: c.value,
    minOrderAmount: c.minOrderAmount,
    maxDiscount: c.maxDiscount,
    usageLimit: c.usageLimit,
    perUserLimit: c.perUserLimit,
    usedCount: 0,
    startsAt: c.startsDaysAgo != null ? iso(daysAgo(c.startsDaysAgo, '00:00')) : null,
    expiresAt: c.expiresInDays != null ? new Date(daysAgo(-c.expiresInDays, '23:59')).toISOString() : null,
    isActive: c.isActive,
    createdAt: iso(daysAgo(c.startsDaysAgo ?? 90, '00:00')),
    updatedAt: iso(daysAgo(c.startsDaysAgo ?? 90, '00:00')),
  }));
  const couponByCode = new Map(coupons.map((c) => [c.code, c]));

  // orders
  const orders: OrderRow[] = [];
  const orderItems: OrderItemRow[] = [];
  const history: HistoryRow[] = [];
  const payments: Payment[] = [];
  const shipments: ShipmentRow[] = [];
  const shipmentEvents: ShipmentEventRow[] = [];
  const redemptions: RedemptionRow[] = [];
  const adminActor = { id: admin.id, name: admin.name, role: 'admin' as const };

  for (const s of ORDERS) {
    const c = customerByKey.get(s.customer)!;
    const userId = `u-${c.key}`;
    const id = `o-${s.n}`;
    const placed = daysAgo(s.ago, s.at);

    const items: OrderItemRow[] = s.items.map(([productId, quantity], i) => {
      const p = productById.get(productId)!;
      const v = variantByProduct.get(productId)!;
      return {
        id: `${id}-i${i + 1}`,
        orderId: id,
        productId,
        variantId: v.id,
        productName: p.name,
        variantName: v.name,
        sku: v.sku,
        imageUrl: p.image,
        unitPrice: v.price,
        quantity,
        lineTotal: v.price * quantity,
      };
    });
    const coupon = s.coupon ? couponByCode.get(s.coupon)! : null;
    const pricing = priceBreakdown(
      items.reduce((sum, i) => sum + i.lineTotal, 0),
      coupon,
    );

    // The path this order walked: placed → paid → … → its status (or the status it was cancelled from).
    const reached = s.status === 'cancelled' ? s.cancelledFrom! : s.status;
    const walked: OrderStatus[] = reached === 'pending_payment' ? [] : FULFILMENT_PATH.slice(0, FULFILMENT_PATH.indexOf(reached) + 1);
    const times: Partial<Record<OrderStatus, number>> = { pending_payment: placed };
    let t = placed;
    for (const st of walked) {
      t += STEP_DELAY[st] ?? HOUR;
      times[st] = Math.min(t, now - 10 * 60_000);
    }
    const cancelledAt = s.status === 'cancelled' ? Math.min(t + (s.cancelledFrom === 'pending_payment' ? PAYMENT_WINDOW_MS : 5 * HOUR), now - 5 * 60_000) : null;
    const lastAt = cancelledAt ?? t;

    const address: Address = { ...c.address, fullName: c.name, phone: c.phone, country: 'IN', label: 'Home', line2: null };
    orders.push({
      id,
      orderNumber: `EH-${s.n}`,
      userId,
      status: s.status,
      currency: pricing.currency,
      contactEmail: users.find((u) => u.id === userId)!.email,
      contactPhone: c.phone,
      couponId: coupon?.id ?? null,
      couponCode: coupon?.code ?? null,
      shippingAddress: address,
      notes: null,
      trackingNumber: s.courier?.[1] ?? null,
      paymentMethod: PAYMENT_METHOD_LABEL[s.pay],
      paymentDueAt: iso(placed + PAYMENT_WINDOW_MS),
      paidAt: times.paid ? iso(times.paid) : null,
      shippedAt: times.shipped ? iso(times.shipped) : null,
      deliveredAt: times.delivered ? iso(times.delivered) : null,
      cancelledAt: cancelledAt ? iso(cancelledAt) : null,
      cancelReason: s.cancelReason ?? null,
      createdAt: iso(placed),
      updatedAt: iso(lastAt),
      pricing,
    });
    orderItems.push(...items);

    // history
    const customerActor = { id: userId, name: c.name, role: 'customer' as const };
    history.push({ orderId: id, from: null, to: 'pending_payment', note: 'Order placed', at: iso(placed), changedBy: customerActor });
    let prev: OrderStatus = 'pending_payment';
    for (const st of walked) {
      const note =
        st === 'paid'
          ? `Payment confirmed · ${PAYMENT_METHOD_LABEL[s.pay]}`
          : st === 'processing'
            ? s.courier
              ? `Packed. Shipping with ${carrierName(s.courier[0])}`
              : 'Packed and ready to ship'
            : st === 'shipped'
              ? s.courier
                ? 'Picked up by courier'
                : 'Handed to our delivery partner'
              : st === 'out_for_delivery'
                ? 'Out for delivery'
                : 'Delivered';
      // Payment and courier scans are recorded by the system; packing and hand-moved steps by the admin.
      const bySystem = st === 'paid' || (Boolean(s.courier) && st !== 'processing');
      history.push({ orderId: id, from: prev, to: st, note, at: iso(times[st]!), changedBy: bySystem ? null : adminActor });
      prev = st;
    }
    if (cancelledAt) {
      history.push({
        orderId: id,
        from: prev,
        to: 'cancelled',
        note: s.cancelReason ?? null,
        at: iso(cancelledAt),
        changedBy: s.cancelledFrom === 'pending_payment' ? null : adminActor,
      });
    }

    // payment: online methods succeed at "paid"; COD is collected at delivery
    const payStatus: Payment['status'] =
      s.status === 'cancelled'
        ? s.cancelledFrom === 'pending_payment' || s.pay === 'cod'
          ? 'failed'
          : 'refunded'
        : s.status === 'pending_payment'
          ? 'created'
          : s.pay === 'cod'
            ? s.status === 'delivered'
              ? 'succeeded'
              : 'created'
            : 'succeeded';
    payments.push({
      id: `pay-${s.n}`,
      orderId: id,
      provider: s.pay,
      providerPaymentId: `${s.pay}_EH${s.n}`,
      amount: pricing.total,
      currency: pricing.currency,
      status: payStatus,
      failureReason: payStatus === 'failed' ? 'ORDER_CANCELLED' : payStatus === 'refunded' ? 'ORDER_CANCELLED_REFUNDED' : null,
      createdAt: iso(placed),
      updatedAt: iso(payStatus === 'succeeded' && s.pay === 'cod' ? times.delivered! : lastAt),
    });

    if (coupon && s.status !== 'cancelled') redemptions.push({ couponId: coupon.id, userId, orderId: id });

    // courier tracking (option B): label at packing, then the scans the order went through
    if (s.courier) {
      const [carrier, trackingNumber] = s.courier;
      const shipmentId = `sh-${s.n}`;
      const scans: [ShipmentStatus, number, string | null][] = [['label_created', times.processing!, null]];
      if (times.shipped) {
        scans.push(['picked_up', times.shipped, `${c.address.city === 'Bengaluru' ? 'Mysuru' : 'Bengaluru'} hub`]);
        scans.push(['in_transit', Math.min(times.shipped + 14 * HOUR, now - 20 * 60_000), `${c.address.city} sorting centre`]);
      }
      if (times.out_for_delivery) scans.push(['out_for_delivery', times.out_for_delivery, c.address.city]);
      if (times.delivered) scans.push(['delivered', times.delivered, c.address.city]);
      scans.sort((a, b) => a[1] - b[1]);
      const last = scans[scans.length - 1];
      shipments.push({
        id: shipmentId,
        orderId: id,
        carrier,
        carrierName: carrierName(carrier),
        trackingNumber,
        trackingUrl: null,
        status: last[0],
        estimatedDeliveryAt: times.delivered ? null : new Date(times.processing! + 5 * DAY).toISOString(),
        lastEventAt: iso(last[1]),
        pickedUpAt: times.shipped ? iso(times.shipped) : null,
        deliveredAt: times.delivered ? iso(times.delivered) : null,
        createdAt: iso(times.processing!),
        updatedAt: iso(last[1]),
      });
      scans.forEach(([status, at, location], i) =>
        shipmentEvents.push({
          shipmentId,
          status,
          location,
          description: i === 0 ? `Shipment created with ${carrierName(carrier)}, tracking ${trackingNumber}` : DEFAULT_DESCRIPTION[status],
          occurredAt: iso(at),
          source: i === 0 ? 'admin' : 'carrier',
          applied: true,
          externalEventId: i === 0 ? null : `${carrier}-${trackingNumber}-${i}`,
          recordedAt: iso(at),
        }),
      );
    }
  }

  for (const c of coupons) c.usedCount = redemptions.filter((r) => r.couponId === c.id).length;

  return { users, categories, products, variants, images, orders, orderItems, history, payments, shipments, shipmentEvents, coupons, redemptions };
}
