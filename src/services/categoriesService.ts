/** Categories on the Redux store. Rules follow the backend's categories module. */
import { badRequest, conflict, notFound, validator } from '@/lib/errors';
import { SLUG_RE, slugify } from '@/lib/rules';
import type { Category } from '@/lib/types';
import { toCategory } from '@/store/selectors';
import { categoryCreated, categoryPatched, categoryRemoved, type CategoryRow } from '@/store/slices/dbSlice';
import { db, dispatch, isHttpUrl, newId, nowIso } from './store';

export interface CategoryInput {
  name: string;
  slug?: string;
  description?: string | null;
  imageUrl?: string | null;
  parentId?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}

const ordered = (rows: CategoryRow[]) => [...rows].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));

/** Flat list (for pickers) or a tree; inactive categories are included. */
export async function listCategories({ tree = false } = {}): Promise<Category[]> {
  const state = db();
  const all = ordered(state.categories).map((c) => toCategory(state, c.id));
  if (!tree) return all;
  const build = (parentId: string | null): Category[] =>
    all.filter((c) => c.parentId === parentId).map((c) => ({ ...c, children: build(c.id) }));
  return build(null);
}

function check(input: Partial<CategoryInput>, partial: boolean) {
  const v = validator();
  if (!partial || input.name !== undefined) {
    const name = input.name?.trim() ?? '';
    v.check(name.length >= 2 && name.length <= 100, 'name', 'Name: 2–100 characters');
  }
  if (input.slug) v.check(SLUG_RE.test(input.slug) && input.slug.length <= 120, 'slug', 'Slug: lowercase letters, digits and single hyphens');
  if (input.description) v.check(input.description.trim().length <= 1000, 'description', 'Description: at most 1,000 characters');
  if (input.imageUrl) v.check(isHttpUrl(input.imageUrl), 'imageUrl', 'Image must be a full http(s) URL');
  if (input.sortOrder !== undefined) v.check(Number.isInteger(input.sortOrder) && input.sortOrder >= 0 && input.sortOrder <= 10_000, 'sortOrder', 'Sort order: 0–10,000');
  if (partial) v.check(Object.keys(input).length > 0, 'name', 'Provide at least one field to update');
  v.done();
}

function assertSlugFree(slug: string, exceptId?: string) {
  if (db().categories.some((c) => c.slug === slug && c.id !== exceptId)) {
    throw conflict(`Slug "${slug}" is already used by another category`, 'SLUG_TAKEN');
  }
}

function assertValidParent(id: string | null, parentId: string | null | undefined) {
  if (!parentId) return;
  const cats = db().categories;
  if (!cats.some((c) => c.id === parentId)) throw badRequest('Parent category does not exist', 'PARENT_NOT_FOUND');
  // Walk up from the new parent: reaching `id` means a cycle.
  for (let cur: string | null = parentId; cur; cur = cats.find((c) => c.id === cur)?.parentId ?? null) {
    if (cur === id) throw badRequest('A category cannot be moved under itself or its own descendant', 'CATEGORY_CYCLE');
  }
}

export async function createCategory(input: CategoryInput): Promise<Category> {
  check(input, false);
  const slug = input.slug || slugify(input.name);
  assertSlugFree(slug);
  assertValidParent(null, input.parentId);
  const at = nowIso();
  const row: CategoryRow = {
    id: newId('cat'),
    name: input.name.trim(),
    slug,
    description: input.description?.trim() || null,
    imageUrl: input.imageUrl || null,
    parentId: input.parentId || null,
    sortOrder: input.sortOrder ?? 0,
    isActive: input.isActive ?? true,
    createdAt: at,
    updatedAt: at,
  };
  dispatch(categoryCreated(row));
  return toCategory(db(), row.id);
}

export async function updateCategory(id: string, input: Partial<CategoryInput>): Promise<Category> {
  check(input, true);
  if (!db().categories.some((c) => c.id === id)) throw notFound('Category', 'CATEGORY_NOT_FOUND');
  if (input.slug) assertSlugFree(input.slug, id);
  if (input.parentId !== undefined) assertValidParent(id, input.parentId);
  const changes: Partial<CategoryRow> = { updatedAt: nowIso() };
  if (input.name !== undefined) changes.name = input.name.trim();
  if (input.slug) changes.slug = input.slug;
  if (input.description !== undefined) changes.description = input.description?.trim() || null;
  if (input.imageUrl !== undefined) changes.imageUrl = input.imageUrl || null;
  if (input.parentId !== undefined) changes.parentId = input.parentId || null;
  if (input.sortOrder !== undefined) changes.sortOrder = input.sortOrder;
  if (input.isActive !== undefined) changes.isActive = input.isActive;
  dispatch(categoryPatched({ id, changes }));
  return toCategory(db(), id);
}

/** Refused (409 CATEGORY_IN_USE) while it still has sub-categories or products. */
export async function deleteCategory(id: string): Promise<void> {
  const state = db();
  if (!state.categories.some((c) => c.id === id)) throw notFound('Category', 'CATEGORY_NOT_FOUND');
  const children = state.categories.filter((c) => c.parentId === id).length;
  const products = state.products.filter((p) => p.categoryId === id).length;
  if (children || products) {
    throw conflict('Category still has sub-categories or products; move or remove them first', 'CATEGORY_IN_USE', { children, products });
  }
  dispatch(categoryRemoved(id));
}
