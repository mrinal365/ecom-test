'use client';

import React from 'react';
import { SelectField, TextAreaField, TextField, Toggle } from '@/components/ui/Field';
import type { Category, ProductStatus } from '@/lib/types';

export interface ProductDetailsValue {
  name: string;
  slug: string;
  brand: string;
  categoryId: string;
  status: ProductStatus;
  isFeatured: boolean;
  description: string;
}

export const EMPTY_DETAILS: ProductDetailsValue = {
  name: '',
  slug: '',
  brand: '',
  categoryId: '',
  status: 'draft',
  isFeatured: false,
  description: '',
};

/** Indent sub-categories under their parent in a flat <select>. */
export function categoryOptions(categories: Category[]) {
  const byParent = new Map<string | null, Category[]>();
  for (const c of categories) {
    const list = byParent.get(c.parentId) ?? [];
    list.push(c);
    byParent.set(c.parentId, list);
  }
  const out: { id: string; label: string; isActive: boolean }[] = [];
  const walk = (parent: string | null, depth: number) => {
    for (const c of (byParent.get(parent) ?? []).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))) {
      out.push({ id: c.id, label: `${' '.repeat(depth)}${c.name}`, isActive: c.isActive });
      walk(c.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

export function ProductDetailsFields({
  value,
  onChange,
  categories,
  errors = {},
}: {
  value: ProductDetailsValue;
  onChange: (next: ProductDetailsValue) => void;
  categories: Category[];
  errors?: Record<string, string>;
}) {
  const set = <K extends keyof ProductDetailsValue>(key: K, v: ProductDetailsValue[K]) => onChange({ ...value, [key]: v });

  return (
    <div className="grid sm:grid-cols-2 gap-4">
      <TextField
        label="Name"
        required
        value={value.name}
        maxLength={200}
        onChange={(e) => set('name', e.target.value)}
        error={errors.name}
        placeholder="e.g. Crochet Sunflower Keychain"
        className="sm:col-span-2"
      />
      <TextField
        label="URL slug"
        value={value.slug}
        onChange={(e) => set('slug', e.target.value.toLowerCase())}
        error={errors.slug}
        placeholder="made from the name if empty"
        hint="Lowercase letters, digits and hyphens."
      />
      <TextField label="Brand / maker" value={value.brand} maxLength={100} onChange={(e) => set('brand', e.target.value)} error={errors.brand} />
      <SelectField label="Category" value={value.categoryId} onChange={(e) => set('categoryId', e.target.value)} error={errors.categoryId}>
        <option value="">No category</option>
        {categoryOptions(categories).map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
            {c.isActive ? '' : ' (hidden)'}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Status"
        value={value.status}
        onChange={(e) => set('status', e.target.value as ProductStatus)}
        error={errors.status}
        hint={value.status === 'active' ? 'Visible on the storefront.' : value.status === 'draft' ? 'Only admins can see it.' : 'Hidden; past orders keep it.'}
      >
        <option value="draft">Draft</option>
        <option value="active">Active</option>
        <option value="archived">Archived</option>
      </SelectField>
      <TextAreaField
        label="Description"
        value={value.description}
        maxLength={10000}
        onChange={(e) => set('description', e.target.value)}
        error={errors.description}
        className="sm:col-span-2"
        rows={5}
        placeholder="Materials, size, care instructions, the story behind it…"
      />
      <div className="sm:col-span-2">
        <Toggle
          checked={value.isFeatured}
          onChange={(v) => set('isFeatured', v)}
          label="Featured"
          description="Shown in featured sections on the storefront."
        />
      </div>
    </div>
  );
}
