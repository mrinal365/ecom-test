/** Products, variants, stock and images, on the Redux store. Rules follow the backend's products module. */
import { badRequest, conflict, notFound, unprocessable, validator } from '@/lib/errors';
import { SKU_RE, SLUG_RE, slugify } from '@/lib/rules';
import type { Paginated, Paise, ProductDetail, ProductImage, ProductStatus, ProductSummary, Variant } from '@/lib/types';
import { paginate, toProductDetail, toProductSummary } from '@/store/selectors';
import {
  imageAdded,
  imageRemoved,
  productCreated,
  productPatched,
  variantAdded,
  variantPatched,
  type ProductRow,
} from '@/store/slices/dbSlice';
import { clean, db, dispatch, isImageUrl, newId, nowIso } from './store';

export type ProductSort = 'newest' | 'name_asc' | 'price_asc' | 'price_desc' | 'rating' | 'relevance';

export interface ProductFilters {
  page?: number;
  limit?: number;
  q?: string;
  /** Category id or slug. */
  category?: string;
  status?: ProductStatus;
  inStock?: boolean;
  featured?: boolean;
  sort?: ProductSort;
}

export interface VariantInput {
  /** Optional: generated from the product name when empty. */
  sku?: string;
  name: string;
  attributes?: Record<string, string>;
  price: Paise;
  compareAtPrice?: Paise | null;
  stock?: number;
  isActive?: boolean;
}

export interface ImageInput {
  url: string;
  alt?: string | null;
  position?: number;
}

export interface ProductFields {
  name: string;
  slug?: string;
  description?: string;
  brand?: string | null;
  categoryId?: string | null;
  status?: ProductStatus;
  isFeatured?: boolean;
}

export interface CreateProductInput extends ProductFields {
  variants: VariantInput[];
  images?: ImageInput[];
}

const STATUSES: ProductStatus[] = ['draft', 'active', 'archived'];
const isMoney = (n: unknown) => typeof n === 'number' && Number.isInteger(n) && n >= 0;

function findProduct(idOrSlug: string): ProductRow {
  const p = db().products.find((x) => x.id === idOrSlug || x.slug === idOrSlug);
  if (!p) throw notFound('Product', 'PRODUCT_NOT_FOUND');
  return p;
}

function findVariant(productId: string, variantId: string): Variant {
  const v = db().variants.find((x) => x.id === variantId);
  if (!v || v.productId !== productId) throw notFound('Variant', 'VARIANT_NOT_FOUND');
  return v;
}

const slugTaken = (slug: string, exceptId?: string) => db().products.some((p) => p.slug === slug && p.id !== exceptId);

function uniqueSlug(base: string) {
  let slug = base || 'product';
  for (let n = 2; slugTaken(slug); n++) slug = `${base}-${n}`;
  return slug;
}

function assertCategory(categoryId: string | null | undefined) {
  if (categoryId && !db().categories.some((c) => c.id === categoryId)) {
    throw badRequest('Category does not exist', 'CATEGORY_NOT_FOUND');
  }
}

function assertSkusFree(skus: string[], exceptVariantId?: string) {
  const seen = new Set<string>();
  for (const sku of skus) {
    if (seen.has(sku)) throw conflict(`SKU "${sku}" appears twice in the request`, 'SKU_TAKEN');
    seen.add(sku);
    if (db().variants.some((v) => v.sku === sku && v.id !== exceptVariantId)) throw conflict(`SKU "${sku}" is already in use`, 'SKU_TAKEN');
  }
}

function checkProductFields(v: ReturnType<typeof validator>, f: Partial<ProductFields>, partial: boolean) {
  if (!partial || f.name !== undefined) {
    const name = f.name?.trim() ?? '';
    v.check(name.length >= 2 && name.length <= 200, 'name', 'Name: 2–200 characters');
  }
  if (f.slug !== undefined && f.slug !== '') v.check(SLUG_RE.test(f.slug) && f.slug.length <= 120, 'slug', 'Slug: lowercase letters, digits and single hyphens');
  if (f.description !== undefined) v.check(f.description.length <= 10_000, 'description', 'Description: at most 10,000 characters');
  if (f.brand) v.check(f.brand.trim().length <= 100, 'brand', 'Brand: at most 100 characters');
  if (f.status !== undefined) v.check(STATUSES.includes(f.status), 'status', 'Choose a status');
}

function checkVariant(v: ReturnType<typeof validator>, input: Partial<VariantInput>, partial: boolean, prefix = '') {
  const field = (k: string) => (prefix ? `${prefix}.${k}` : k);
  // Left empty, the SKU is generated (see suggestSku); a typed one must be well formed.
  if (input.sku) v.check(SKU_RE.test(input.sku.trim().toUpperCase()), field('sku'), 'SKU: 2–64 chars, letters, digits, - and _');
  if (!partial || input.name !== undefined) {
    const name = input.name?.trim() ?? '';
    v.check(name.length >= 1 && name.length <= 100, field('name'), 'Variant name: 1–100 characters');
  }
  if (!partial || input.price !== undefined) v.check(isMoney(input.price), field('price'), 'Price must be a whole number of paise, 0 or more');
  if (input.compareAtPrice != null) v.check(isMoney(input.compareAtPrice), field('compareAtPrice'), 'Compare-at price must be a whole number of paise');
  if (input.stock !== undefined) v.check(Number.isInteger(input.stock) && input.stock >= 0 && input.stock <= 1_000_000, field('stock'), 'Stock: a whole number from 0 to 1,000,000');
  if (input.price !== undefined && input.compareAtPrice != null && isMoney(input.price)) {
    v.check(input.compareAtPrice >= input.price, field('compareAtPrice'), 'compareAtPrice must be greater than or equal to price');
  }
}

const normalizeVariant = (productId: string, input: VariantInput & { sku: string }, at: string): Variant => ({
  id: newId('v'),
  productId,
  sku: input.sku.trim().toUpperCase(),
  name: input.name.trim(),
  attributes: input.attributes ?? {},
  price: input.price,
  compareAtPrice: input.compareAtPrice ?? null,
  stock: input.stock ?? 0,
  isActive: input.isActive ?? true,
  createdAt: at,
  updatedAt: at,
});

// ─── automatic SKUs ───

/** "Crochet Marigold Garland" → "EH-CROCHET-MARIGOLD": the store prefix and the first two words. */
function skuStem(productName: string) {
  const words = productName
    .toUpperCase()
    .normalize('NFKD')
    .replace(/[^A-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.slice(0, 10));
  return ['EH', ...(words.length ? words : ['ITEM'])].join('-');
}

/**
 * The next free SKU for a product: EH-CROCHET-MARIGOLD-01, -02, …
 * `reserved` holds SKUs already picked in the same save.
 */
export function suggestSku(productName: string, reserved: string[] = []): string {
  const stem = skuStem(productName);
  const taken = new Set([...db().variants.map((v) => v.sku), ...reserved]);
  for (let n = 1; ; n++) {
    const sku = `${stem}-${String(n).padStart(2, '0')}`;
    if (!taken.has(sku)) return sku;
  }
}

/** Suggested SKU for a new variant of an existing product. */
export function suggestSkuFor(productId: string): string {
  const p = db().products.find((x) => x.id === productId);
  return suggestSku(p?.name ?? 'Item');
}

/** Fills in a SKU for every variant left without one. */
function withSkus<T extends { sku?: string }>(productName: string, variants: T[]): (T & { sku: string })[] {
  const picked: string[] = [];
  return variants.map((v) => {
    const typed = (v.sku ?? '').trim().toUpperCase();
    const sku = typed || suggestSku(productName, picked);
    picked.push(sku);
    return { ...v, sku };
  });
}

// ─── reads ───

/** Admins see drafts and archived products too. */
export async function listProducts(filters: ProductFilters): Promise<Paginated<ProductSummary>> {
  const f = clean(filters);
  const state = db();
  const q = f.q?.trim().toLowerCase();
  const category = f.category ? state.categories.find((c) => c.id === f.category || c.slug === f.category) : undefined;
  let rows = state.products
    .filter((p) => {
      if (f.category && p.categoryId !== category?.id) return false;
      if (f.status && p.status !== f.status) return false;
      if (f.featured !== undefined && p.isFeatured !== f.featured) return false;
      if (q) {
        const skus = state.variants.filter((v) => v.productId === p.id).map((v) => v.sku);
        const hay = [p.name, p.slug, p.brand, p.description, ...skus].filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .map((p) => toProductSummary(state, p))
    .filter((p) => f.inStock === undefined || p.inStock === f.inStock);

  const sort = f.sort ?? 'newest';
  const nameHit = (p: ProductSummary) => (q && p.name.toLowerCase().includes(q) ? 0 : 1);
  rows = [...rows].sort((a, b) => {
    switch (sort) {
      case 'name_asc':
        return a.name.localeCompare(b.name);
      case 'price_asc':
        return a.price.min - b.price.min;
      case 'price_desc':
        return b.price.min - a.price.min;
      case 'rating':
        return b.rating.average - a.rating.average || b.rating.count - a.rating.count;
      case 'relevance':
        return nameHit(a) - nameHit(b) || a.name.localeCompare(b.name);
      default:
        return b.createdAt.localeCompare(a.createdAt) || a.name.localeCompare(b.name);
    }
  });
  return paginate(rows, f.page, f.limit);
}

export async function getProduct(id: string): Promise<ProductDetail> {
  return toProductDetail(db(), findProduct(id));
}

// ─── products ───

export async function createProduct(input: CreateProductInput): Promise<ProductDetail> {
  const v = validator();
  checkProductFields(v, input, false);
  v.check(Array.isArray(input.variants) && input.variants.length >= 1, 'variants', 'A product needs at least one variant');
  (input.variants ?? []).forEach((variant, i) => checkVariant(v, variant, false, `variants.${i}`));
  (input.images ?? []).forEach((img, i) => v.check(isImageUrl(img.url ?? ''), `images.${i}.url`, 'Image must be a full http(s) URL or a /path'));
  v.done();

  assertCategory(input.categoryId);
  if (input.slug && slugTaken(input.slug)) throw conflict(`Slug "${input.slug}" is already used`, 'SLUG_TAKEN');
  const variants = withSkus(input.name.trim(), input.variants);
  assertSkusFree(variants.map((x) => x.sku));

  const at = nowIso();
  const id = newId('p');
  const product: ProductRow = {
    id,
    name: input.name.trim(),
    slug: input.slug || uniqueSlug(slugify(input.name)),
    description: input.description ?? null,
    brand: input.brand?.trim() || null,
    status: input.status ?? 'draft',
    categoryId: input.categoryId ?? null,
    isFeatured: input.isFeatured ?? false,
    ratingAverage: 0,
    ratingCount: 0,
    createdAt: at,
    updatedAt: at,
  };
  dispatch(
    productCreated({
      product,
      variants: variants.map((x) => normalizeVariant(id, x, at)),
      images: (input.images ?? []).map((img, i) => ({ id: newId('img'), productId: id, url: img.url, alt: img.alt ?? null, position: img.position ?? i })),
    }),
  );
  return getProduct(id);
}

export async function updateProduct(id: string, input: Partial<ProductFields>): Promise<ProductDetail> {
  const v = validator();
  checkProductFields(v, input, true);
  v.check(Object.keys(input).length > 0, 'name', 'Provide at least one field to update');
  v.done();

  const existing = findProduct(id);
  if (input.categoryId !== undefined) assertCategory(input.categoryId);
  if (input.slug && slugTaken(input.slug, existing.id)) throw conflict(`Slug "${input.slug}" is already used`, 'SLUG_TAKEN');
  if (input.status === 'active') {
    const active = db().variants.filter((x) => x.productId === existing.id && x.isActive);
    if (!active.length) throw unprocessable('A product needs at least one active variant to be published', 'NO_ACTIVE_VARIANTS');
  }
  const changes: Partial<ProductRow> = { updatedAt: nowIso() };
  if (input.name !== undefined) changes.name = input.name.trim();
  if (input.slug) changes.slug = input.slug;
  if (input.description !== undefined) changes.description = input.description || null;
  if (input.brand !== undefined) changes.brand = input.brand?.trim() || null;
  if (input.categoryId !== undefined) changes.categoryId = input.categoryId;
  if (input.status !== undefined) changes.status = input.status;
  if (input.isFeatured !== undefined) changes.isFeatured = input.isFeatured;
  dispatch(productPatched({ id: existing.id, changes }));
  return getProduct(existing.id);
}

/** Soft delete: the product becomes archived and leaves the storefront. */
export async function archiveProduct(id: string): Promise<void> {
  const p = findProduct(id);
  dispatch(productPatched({ id: p.id, changes: { status: 'archived', updatedAt: nowIso() } }));
}

// ─── variants and stock ───

export async function addVariant(productId: string, input: VariantInput): Promise<Variant> {
  const v = validator();
  checkVariant(v, input, false);
  v.done();
  const p = findProduct(productId);
  const [withSku] = withSkus(p.name, [input]);
  assertSkusFree([withSku.sku]);
  const variant = normalizeVariant(p.id, withSku, nowIso());
  dispatch(variantAdded(variant));
  return { ...variant, inStock: variant.stock > 0 };
}

export async function updateVariant(productId: string, variantId: string, input: Partial<VariantInput>): Promise<Variant> {
  const v = validator();
  checkVariant(v, input, true);
  v.check(Object.keys(input).length > 0, 'name', 'Provide at least one field to update');
  v.done();
  const current = findVariant(productId, variantId);
  const price = input.price ?? current.price;
  const compareAtPrice = input.compareAtPrice !== undefined ? input.compareAtPrice : current.compareAtPrice;
  if (compareAtPrice != null && compareAtPrice < price) {
    throw unprocessable('compareAtPrice must be greater than or equal to price', 'INVALID_COMPARE_AT_PRICE');
  }
  const changes: Partial<Variant> = { updatedAt: nowIso() };
  if (input.sku) {
    changes.sku = input.sku.trim().toUpperCase();
    assertSkusFree([changes.sku], variantId);
  }
  if (input.name !== undefined) changes.name = input.name.trim();
  if (input.attributes !== undefined) changes.attributes = input.attributes;
  if (input.price !== undefined) changes.price = input.price;
  if (input.compareAtPrice !== undefined) changes.compareAtPrice = input.compareAtPrice;
  if (input.stock !== undefined) changes.stock = input.stock;
  if (input.isActive !== undefined) changes.isActive = input.isActive;
  dispatch(variantPatched({ id: variantId, changes }));
  const updated = findVariant(productId, variantId);
  return { ...updated, inStock: updated.stock > 0 };
}

/** Variants are never hard-deleted (order lines point at them); this hides one. */
export async function deactivateVariant(productId: string, variantId: string): Promise<void> {
  findVariant(productId, variantId);
  dispatch(variantPatched({ id: variantId, changes: { isActive: false, updatedAt: nowIso() } }));
}

/** Exactly one of delta (relative) or set (absolute). */
export async function adjustStock(productId: string, variantId: string, input: { delta?: number; set?: number; reason?: string }): Promise<Variant> {
  const v = validator();
  const hasDelta = input.delta !== undefined;
  const hasSet = input.set !== undefined;
  v.check(hasDelta !== hasSet, 'delta', 'Provide exactly one of delta or set');
  if (hasDelta) v.check(Number.isInteger(input.delta) && Math.abs(input.delta!) <= 1_000_000, 'delta', 'Change must be a whole number');
  if (hasSet) v.check(Number.isInteger(input.set) && input.set! >= 0 && input.set! <= 1_000_000, 'set', 'Stock: a whole number from 0 to 1,000,000');
  v.check(!input.reason || input.reason.trim().length <= 200, 'reason', 'Reason: at most 200 characters');
  v.done();
  const current = findVariant(productId, variantId);
  const change = hasSet ? input.set! - current.stock : input.delta!;
  const next = current.stock + change;
  if (next < 0) throw unprocessable('Stock cannot go below zero', 'INSUFFICIENT_STOCK', { stock: current.stock, delta: change });
  dispatch(variantPatched({ id: variantId, changes: { stock: next, updatedAt: nowIso() } }));
  const updated = findVariant(productId, variantId);
  return { ...updated, inStock: updated.stock > 0 };
}

// ─── images ───

export async function addImage(productId: string, input: ImageInput): Promise<ProductImage> {
  const v = validator();
  v.check(isImageUrl((input.url ?? '').trim()), 'url', 'Image must be a full http(s) URL or a /path');
  v.check(!input.alt || input.alt.trim().length <= 200, 'alt', 'Alt text: at most 200 characters');
  v.done();
  const p = findProduct(productId);
  const existing = db().images.filter((i) => i.productId === p.id);
  const image = {
    id: newId('img'),
    productId: p.id,
    url: input.url.trim(),
    alt: input.alt?.trim() || null,
    position: input.position ?? (existing.length ? Math.max(...existing.map((i) => i.position)) + 1 : 0),
  };
  dispatch(imageAdded(image));
  const { productId: _p, ...out } = image;
  return out;
}

export async function deleteImage(productId: string, imageId: string): Promise<void> {
  const img = db().images.find((i) => i.id === imageId && i.productId === productId);
  if (!img) throw notFound('Image', 'IMAGE_NOT_FOUND');
  dispatch(imageRemoved(imageId));
}
