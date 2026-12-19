/** Coupons on the Redux store. Rules follow the backend's coupons module. */
import { conflict, notFound, validator } from '@/lib/errors';
import { COUPON_CODE_RE } from '@/lib/rules';
import type { Coupon, Paginated, Paise } from '@/lib/types';
import { paginate } from '@/store/selectors';
import { couponCreated, couponPatched, couponRemoved } from '@/store/slices/dbSlice';
import { clean, db, dispatch, isIsoDate, newId, nowIso } from './store';

export interface CouponFilters {
  page?: number;
  limit?: number;
  q?: string;
  isActive?: boolean;
}

export interface CouponInput {
  code: string;
  description?: string | null;
  type: 'percentage' | 'fixed';
  /** Percent (1–100) for percentage coupons, paise for fixed ones. */
  value: number;
  minOrderAmount?: Paise;
  maxDiscount?: Paise | null;
  usageLimit?: number | null;
  perUserLimit?: number;
  startsAt?: string | null;
  expiresAt?: string | null;
  isActive?: boolean;
}

const isMoney = (n: unknown) => typeof n === 'number' && Number.isInteger(n) && n >= 0;
const posInt = (n: unknown) => typeof n === 'number' && Number.isInteger(n) && n > 0;

export async function listCoupons(filters: CouponFilters): Promise<Paginated<Coupon>> {
  const f = clean(filters);
  const q = f.q?.trim().toUpperCase();
  const rows = db()
    .coupons.filter((c) => (!q || c.code.includes(q)) && (f.isActive === undefined || c.isActive === f.isActive))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return paginate(rows, f.page, f.limit);
}

function check(input: Partial<CouponInput>, current: Coupon | null) {
  const v = validator();
  const partial = current !== null;
  if (!partial || input.code !== undefined) v.check(COUPON_CODE_RE.test((input.code ?? '').trim().toUpperCase()), 'code', 'Code: 3–32 letters, digits, _ or -');
  if (input.description) v.check(input.description.trim().length <= 300, 'description', 'Description: at most 300 characters');
  if (!partial || input.type !== undefined) v.check(input.type === 'percentage' || input.type === 'fixed', 'type', 'Choose percentage or fixed');
  if (!partial || input.value !== undefined) v.check(posInt(input.value), 'value', 'Value must be a whole number above 0');
  const type = input.type ?? current?.type;
  const value = input.value ?? current?.value;
  if (type === 'percentage' && posInt(value)) v.check(value! <= 100, 'value', 'Percentage value must be 1–100');
  if (input.minOrderAmount !== undefined) v.check(isMoney(input.minOrderAmount), 'minOrderAmount', 'Minimum order must be 0 or more');
  if (input.maxDiscount != null) v.check(isMoney(input.maxDiscount), 'maxDiscount', 'Maximum discount must be 0 or more');
  if (input.usageLimit != null) v.check(posInt(input.usageLimit), 'usageLimit', 'Usage limit must be a whole number above 0');
  if (input.perUserLimit !== undefined) v.check(posInt(input.perUserLimit) && input.perUserLimit <= 100, 'perUserLimit', 'Per-customer limit: 1–100');
  if (input.startsAt) v.check(isIsoDate(input.startsAt), 'startsAt', 'Start must be a valid date');
  if (input.expiresAt) v.check(isIsoDate(input.expiresAt), 'expiresAt', 'Expiry must be a valid date');
  const startsAt = input.startsAt !== undefined ? input.startsAt : current?.startsAt;
  const expiresAt = input.expiresAt !== undefined ? input.expiresAt : current?.expiresAt;
  if (startsAt && expiresAt && isIsoDate(startsAt) && isIsoDate(expiresAt)) {
    v.check(new Date(startsAt) < new Date(expiresAt), 'expiresAt', 'expiresAt must be after startsAt');
  }
  if (partial) v.check(Object.keys(input).length > 0, 'code', 'Provide at least one field to update');
  v.done();
}

const codeTaken = (code: string, exceptId?: string) => db().coupons.some((c) => c.code === code && c.id !== exceptId);

export async function createCoupon(input: CouponInput): Promise<Coupon> {
  check(input, null);
  const code = input.code.trim().toUpperCase();
  if (codeTaken(code)) throw conflict(`Coupon ${code} already exists`, 'COUPON_CODE_TAKEN');
  const at = nowIso();
  const coupon: Coupon = {
    id: newId('cp'),
    code,
    description: input.description?.trim() || null,
    type: input.type,
    value: input.value,
    minOrderAmount: input.minOrderAmount ?? 0,
    maxDiscount: input.maxDiscount ?? null,
    usageLimit: input.usageLimit ?? null,
    perUserLimit: input.perUserLimit ?? 1,
    usedCount: 0,
    startsAt: input.startsAt ?? null,
    expiresAt: input.expiresAt ?? null,
    isActive: input.isActive ?? true,
    createdAt: at,
    updatedAt: at,
  };
  dispatch(couponCreated(coupon));
  return coupon;
}

export async function updateCoupon(id: string, input: Partial<CouponInput>): Promise<Coupon> {
  const current = db().coupons.find((c) => c.id === id);
  if (!current) throw notFound('Coupon', 'COUPON_NOT_FOUND');
  check(input, current);
  const changes: Partial<Coupon> = { ...input, updatedAt: nowIso() };
  if (input.code !== undefined) {
    changes.code = input.code.trim().toUpperCase();
    if (codeTaken(changes.code, id)) throw conflict(`Coupon ${changes.code} already exists`, 'COUPON_CODE_TAKEN');
  }
  if (input.description !== undefined) changes.description = input.description?.trim() || null;
  dispatch(couponPatched({ id, changes }));
  return db().coupons.find((c) => c.id === id)!;
}

export async function deleteCoupon(id: string): Promise<void> {
  if (!db().coupons.some((c) => c.id === id)) throw notFound('Coupon', 'COUPON_NOT_FOUND');
  dispatch(couponRemoved(id));
}
