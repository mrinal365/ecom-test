'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { toast } from 'react-toastify';
import { Archive, PackagePlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge, ProductStatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { TextField } from '@/components/ui/Field';
import { ConfirmDialog } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { ErrorState, Skeleton } from '@/components/ui/States';
import { useApi } from '@/hooks/useApi';
import { formatAttributes } from '@/lib/attributes';
import { dateTime, money, num } from '@/lib/format';
import type { ProductDetail, Variant } from '@/lib/types';
import { DomainError, errorMessage } from '@/lib/errors';
import { listCategories } from '@/services/categoriesService';
import { addImage, archiveProduct, deactivateVariant, deleteImage, getProduct, updateProduct } from '@/services/productsService';
import { ProductDetailsFields, type ProductDetailsValue } from './ProductDetailsFields';
import { StockDialog, VariantDialog } from './VariantDialogs';

function toDetails(p: ProductDetail): ProductDetailsValue {
  return {
    name: p.name,
    slug: p.slug,
    brand: p.brand ?? '',
    categoryId: p.categoryId ?? '',
    status: p.status,
    isFeatured: p.isFeatured,
    description: p.description ?? '',
  };
}

/** Only send what changed, so a PATCH never rewrites fields nobody touched. */
function diffDetails(before: ProductDetailsValue, after: ProductDetailsValue) {
  const out: Record<string, unknown> = {};
  if (after.name.trim() !== before.name) out.name = after.name.trim();
  if (after.slug.trim() !== before.slug) out.slug = after.slug.trim();
  if (after.brand.trim() !== before.brand) out.brand = after.brand.trim() || null;
  if (after.categoryId !== before.categoryId) out.categoryId = after.categoryId || null;
  if (after.status !== before.status) out.status = after.status;
  if (after.isFeatured !== before.isFeatured) out.isFeatured = after.isFeatured;
  if (after.description !== before.description) out.description = after.description;
  return out;
}

function DetailsCard({ product, onSaved }: { product: ProductDetail; onSaved: (p: ProductDetail) => void }) {
  const categories = useApi('categories:flat', () => listCategories());
  const original = toDetails(product);
  const [value, setValue] = useState(original);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const changes = diffDetails(original, value);
  const dirty = Object.keys(changes).length > 0;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const updated = await updateProduct(product.id, changes);
      toast.success('Product saved');
      onSaved(updated);
    } catch (err) {
      if (err instanceof DomainError && err.code === 'VALIDATION_ERROR') setErrors(err.fieldErrors);
      else if (err instanceof DomainError && err.code === 'SLUG_TAKEN') setErrors({ slug: err.message });
      else toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader title="Details" subtitle={`Last updated ${dateTime(product.updatedAt)}`} />
      <form onSubmit={save} noValidate>
        <CardBody>
          {categories.data ? (
            <ProductDetailsFields value={value} onChange={setValue} categories={categories.data} errors={errors} />
          ) : categories.error ? (
            <ErrorState error={categories.error} onRetry={categories.reload} />
          ) : (
            <Skeleton className="h-72" />
          )}
        </CardBody>
        <div className="flex items-center justify-end gap-2 px-5 sm:px-6 py-4 border-t border-line">
          {dirty && (
            <Button variant="ghost" onClick={() => setValue(original)} disabled={saving}>
              Reset
            </Button>
          )}
          <Button type="submit" isLoading={saving} disabled={!dirty}>
            Save details
          </Button>
        </div>
      </form>
    </Card>
  );
}

function VariantsCard({ product, onChanged }: { product: ProductDetail; onChanged: () => void }) {
  const [editing, setEditing] = useState<Variant | 'new' | null>(null);
  const [stockFor, setStockFor] = useState<Variant | null>(null);
  const [deactivating, setDeactivating] = useState<Variant | null>(null);
  const [busy, setBusy] = useState(false);

  const confirmDeactivate = async () => {
    if (!deactivating) return;
    setBusy(true);
    try {
      await deactivateVariant(product.id, deactivating.id);
      toast.success(`${deactivating.name} deactivated`);
      setDeactivating(null);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader
        title="Variants & stock"
        subtitle={`${num(product.totalStock)} units across ${product.variants.filter((v) => v.isActive).length} active variants`}
        action={
          <Button variant="secondary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setEditing('new')}>
            Add variant
          </Button>
        }
      />
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs font-medium text-subtle border-b border-line">
              <th className="px-5 sm:px-6 py-3 font-medium">Variant</th>
              <th className="px-3 py-3 font-medium">SKU</th>
              <th className="px-3 py-3 font-medium text-right">Price</th>
              <th className="px-3 py-3 font-medium text-right">Stock</th>
              <th className="px-3 py-3 font-medium">Status</th>
              <th className="px-5 sm:px-6 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {product.variants.map((v) => (
              <tr key={v.id} className={v.isActive ? '' : 'opacity-60'}>
                <td className="px-5 sm:px-6 py-3">
                  <div className="font-semibold text-ink">{v.name}</div>
                  {Object.keys(v.attributes ?? {}).length > 0 && <div className="text-xs text-subtle">{formatAttributes(v.attributes)}</div>}
                </td>
                <td className="px-3 py-3 font-mono text-xs text-muted">{v.sku}</td>
                <td className="px-3 py-3 text-right tnum whitespace-nowrap">
                  <div className="font-semibold text-ink">{money(v.price)}</div>
                  {v.compareAtPrice != null && <div className="text-xs text-subtle line-through">{money(v.compareAtPrice)}</div>}
                </td>
                <td className="px-3 py-3 text-right tnum">
                  <button
                    type="button"
                    onClick={() => setStockFor(v)}
                    className={`font-semibold underline decoration-dotted underline-offset-4 cursor-pointer hover:text-brand ${
                      v.stock === 0 ? 'text-danger' : v.stock <= 5 ? 'text-accent' : 'text-ink'
                    }`}
                    title="Adjust stock"
                  >
                    {v.stock === 0 ? 'Sold out' : num(v.stock)}
                  </button>
                </td>
                <td className="px-3 py-3">
                  <Badge tone={v.isActive ? 'good' : 'neutral'}>{v.isActive ? 'Active' : 'Inactive'}</Badge>
                </td>
                <td className="px-5 sm:px-6 py-3">
                  <div className="flex justify-end gap-1">
                    <button type="button" onClick={() => setStockFor(v)} title="Adjust stock" aria-label={`Adjust stock for ${v.name}`} className="p-2 rounded-lg text-brand hover:bg-brand-soft cursor-pointer">
                      <PackagePlus className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => setEditing(v)} title="Edit" aria-label={`Edit ${v.name}`} className="p-2 rounded-lg text-brand hover:bg-brand-soft cursor-pointer">
                      <Pencil className="w-4 h-4" />
                    </button>
                    {v.isActive && (
                      <button
                        type="button"
                        onClick={() => setDeactivating(v)}
                        title="Deactivate"
                        aria-label={`Deactivate ${v.name}`}
                        className="p-2 rounded-lg text-danger hover:bg-danger-soft cursor-pointer"
                      >
                        <Archive className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <VariantDialog
          key={editing === 'new' ? 'new' : editing.id}
          productId={product.id}
          variant={editing === 'new' ? null : editing}
          open
          onClose={() => setEditing(null)}
          onSaved={onChanged}
        />
      )}
      {stockFor && <StockDialog key={stockFor.id} productId={product.id} variant={stockFor} open onClose={() => setStockFor(null)} onSaved={onChanged} />}
      <ConfirmDialog
        open={deactivating !== null}
        onClose={() => setDeactivating(null)}
        onConfirm={confirmDeactivate}
        isLoading={busy}
        title={`Deactivate ${deactivating?.name ?? 'variant'}?`}
        confirmLabel="Deactivate"
        body="Customers can no longer buy it. Past orders keep it, and you can switch it back on from Edit."
      />
    </Card>
  );
}

function ImagesCard({ product, onChanged }: { product: ProductDetail; onChanged: () => void }) {
  const [url, setUrl] = useState('');
  const [alt, setAlt] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string>();
  const [removing, setRemoving] = useState<string | null>(null);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    setError(undefined);
    try {
      await addImage(product.id, { url: url.trim(), alt: alt.trim() || null, position: product.images.length });
      setUrl('');
      setAlt('');
      toast.success('Image added');
      onChanged();
    } catch (err) {
      setError(err instanceof DomainError && err.code === 'VALIDATION_ERROR' ? (err.fieldErrors.url ?? err.message) : errorMessage(err));
    } finally {
      setAdding(false);
    }
  };

  const remove = async (imageId: string) => {
    setRemoving(imageId);
    try {
      await deleteImage(product.id, imageId);
      toast.success('Image removed');
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setRemoving(null);
    }
  };

  return (
    <Card>
      <CardHeader title="Images" subtitle="The first image is the thumbnail" />
      <CardBody>
        {product.images.length === 0 ? (
          <p className="text-sm text-muted mb-5">No images yet.</p>
        ) : (
          <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
            {product.images.map((img, i) => (
              <li key={img.id} className="group relative aspect-square rounded-md overflow-hidden border border-line bg-brand-soft">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt={img.alt ?? ''} className="w-full h-full object-cover" />
                {i === 0 && <span className="absolute top-1.5 left-1.5 px-1.5 py-px rounded bg-white/90 text-[11px] font-medium text-ink">Thumbnail</span>}
                <button
                  type="button"
                  onClick={() => remove(img.id)}
                  disabled={removing === img.id}
                  aria-label={`Remove image ${i + 1}`}
                  className="absolute top-1.5 right-1.5 p-1.5 rounded-md bg-white/95 text-danger opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={add} noValidate className="space-y-3">
          <TextField label="Image URL" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" error={error} />
          <div className="flex gap-3 items-end">
            <TextField label="Alt text" value={alt} maxLength={200} onChange={(e) => setAlt(e.target.value)} className="flex-1" />
            <Button type="submit" variant="secondary" isLoading={adding} disabled={!url.trim()}>
              Add
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

export function ProductEditClient() {
  const { id } = useParams<{ id: string }>();
  const { data: product, error, reload, setData } = useApi(`product:${id}`, () => getProduct(id));
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);

  if (error) {
    return (
      <>
        <PageHeader back={{ href: '/products', label: 'Products' }} title="Product" />
        <Card>
          <ErrorState error={error} onRetry={error instanceof DomainError && error.status === 404 ? undefined : reload} />
        </Card>
      </>
    );
  }

  if (!product) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24" />
        <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
          <Skeleton className="h-[480px]" />
          <Skeleton className="h-[480px]" />
        </div>
      </div>
    );
  }

  const archive = async () => {
    setArchiving(true);
    try {
      await archiveProduct(product.id);
      toast.success(`${product.name} archived`);
      setArchiveOpen(false);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setArchiving(false);
    }
  };

  return (
    <>
      <PageHeader
        back={{ href: '/products', label: 'Products' }}
        eyebrow={product.category?.name ?? 'Uncategorised'}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            {product.name}
            <ProductStatusBadge status={product.status} />
          </span>
        }
        subtitle={
          <>
            {product.price.min === product.price.max ? money(product.price.min) : `${money(product.price.min)} – ${money(product.price.max)}`}
            {product.rating.count > 0 && ` · ★ ${product.rating.average.toFixed(1)} from ${product.rating.count} reviews`}
            <span className="font-mono text-xs text-subtle ml-2">/{product.slug}</span>
          </>
        }
        actions={
          product.status !== 'archived' && (
            <Button variant="dangerGhost" icon={<Archive className="w-4 h-4" />} onClick={() => setArchiveOpen(true)}>
              Archive
            </Button>
          )
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_380px] items-start">
        <div className="space-y-6 min-w-0">
          {/* Remount the form when the product changes in the store, so it shows the saved values. */}
          <DetailsCard key={product.updatedAt} product={product} onSaved={setData} />
          <VariantsCard product={product} onChanged={reload} />
        </div>
        <ImagesCard product={product} onChanged={reload} />
      </div>

      <ConfirmDialog
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        onConfirm={archive}
        isLoading={archiving}
        title={`Archive ${product.name}?`}
        confirmLabel="Archive product"
        body="It disappears from the storefront and search. Orders that include it are not affected, and you can make it Active again later."
      />
    </>
  );
}
