'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { ImagePlus, Plus, Trash2 } from 'lucide-react';
import { Button, LinkButton } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { TextField } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/PageHeader';
import { ErrorState, Skeleton } from '@/components/ui/States';
import { useApi } from '@/hooks/useApi';
import { parseAttributes } from '@/lib/attributes';
import { rupeesToPaise } from '@/lib/format';
import { DomainError, errorMessage } from '@/lib/errors';
import { listCategories } from '@/services/categoriesService';
import { createProduct, suggestSku } from '@/services/productsService';
import { EMPTY_DETAILS, ProductDetailsFields, type ProductDetailsValue } from './ProductDetailsFields';

interface VariantRow {
  key: number;
  name: string;
  sku: string;
  price: string;
  compareAt: string;
  stock: string;
  options: string;
}

interface ImageRow {
  key: number;
  url: string;
  alt: string;
}

let rowKey = 0;
const newVariant = (): VariantRow => ({ key: ++rowKey, name: '', sku: '', price: '', compareAt: '', stock: '0', options: '' });
const newImage = (): ImageRow => ({ key: ++rowKey, url: '', alt: '' });

export function NewProductClient() {
  const router = useRouter();
  const categories = useApi('categories:flat', () => listCategories());
  const [details, setDetails] = useState<ProductDetailsValue>(EMPTY_DETAILS);
  const [variants, setVariants] = useState<VariantRow[]>(() => [newVariant()]);
  const [images, setImages] = useState<ImageRow[]>(() => [newImage()]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const updateVariant = (key: number, patch: Partial<VariantRow>) =>
    setVariants((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const updateImage = (key: number, patch: Partial<ImageRow>) => setImages((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const local: Record<string, string> = {};
    variants.forEach((v, i) => {
      if (rupeesToPaise(v.price) === null) local[`variants.${i}.price`] = 'Enter a price in rupees';
      if (v.compareAt && rupeesToPaise(v.compareAt) === null) local[`variants.${i}.compareAtPrice`] = 'Enter an amount in rupees';
    });
    if (Object.keys(local).length) {
      setErrors(local);
      return;
    }

    setSaving(true);
    setErrors({});
    try {
      const product = await createProduct({
        name: details.name.trim(),
        slug: details.slug.trim() || undefined,
        brand: details.brand.trim() || null,
        categoryId: details.categoryId || null,
        status: details.status,
        isFeatured: details.isFeatured,
        description: details.description.trim() || undefined,
        variants: variants.map((v) => ({
          name: v.name.trim() || 'Default',
          sku: v.sku.trim(),
          price: rupeesToPaise(v.price)!,
          compareAtPrice: v.compareAt ? rupeesToPaise(v.compareAt) : null,
          stock: Number.parseInt(v.stock, 10) || 0,
          attributes: parseAttributes(v.options),
        })),
        images: images
          .filter((img) => img.url.trim())
          .map((img, i) => ({ url: img.url.trim(), alt: img.alt.trim() || null, position: i })),
      });
      toast.success(`${product.name} created${product.status === 'draft' ? ' as a draft' : ''}`);
      // Next keeps this page alive in the background after you leave it, so empty
      // the form now: "New product" must open blank next time, not with this product.
      setDetails(EMPTY_DETAILS);
      setVariants([newVariant()]);
      setImages([newImage()]);
      setErrors({});
      router.push(`/products/${product.id}`);
    } catch (err) {
      if (err instanceof DomainError && err.code === 'VALIDATION_ERROR') {
        setErrors(err.fieldErrors);
        toast.error('Some fields need attention');
      } else if (err instanceof DomainError && err.code === 'SLUG_TAKEN') {
        setErrors({ slug: err.message });
      } else {
        toast.error(errorMessage(err));
      }
    } finally {
      setSaving(false);
    }
  };

  // The SKU each variant will get if its box is left empty (same rule the store uses when saving).
  const skuPreview: string[] = [];
  {
    const picked: string[] = [];
    for (const v of variants) {
      const sku = v.sku.trim() || suggestSku(details.name.trim() || 'Item', picked);
      picked.push(sku);
      skuPreview.push(sku);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <PageHeader
        back={{ href: '/products', label: 'Products' }}
        title="New product"
        subtitle="Start it as a draft, check it, then set it to Active to put it on the storefront."
        actions={
          <>
            <LinkButton href="/products" variant="secondary">
              Discard
            </LinkButton>
            <Button type="submit" isLoading={saving}>
              Create product
            </Button>
          </>
        }
      />

      <div className="space-y-6 max-w-4xl">
        <Card>
          <CardHeader title="Details" />
          <CardBody>
            {categories.error ? (
              <ErrorState error={categories.error} onRetry={categories.reload} />
            ) : !categories.data ? (
              <Skeleton className="h-72" />
            ) : (
              <ProductDetailsFields value={details} onChange={setDetails} categories={categories.data} errors={errors} />
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Variants"
            subtitle="Each sellable version (colour, size…) with its own SKU, price and stock. At least one."
            action={
              <Button variant="secondary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setVariants((r) => [...r, newVariant()])}>
                Add variant
              </Button>
            }
          />
          <div className="divide-y divide-line">
            {variants.map((v, i) => (
              <div key={v.key} className="px-5 sm:px-6 py-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[13px] font-medium text-ink">Variant {i + 1}</span>
                  {variants.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setVariants((rows) => rows.filter((r) => r.key !== v.key))}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-danger hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  )}
                </div>
                <div className="grid sm:grid-cols-6 gap-4">
                  <TextField
                    label="Name"
                    value={v.name}
                    onChange={(e) => updateVariant(v.key, { name: e.target.value })}
                    error={errors[`variants.${i}.name`]}
                    placeholder="e.g. Large · Mustard"
                    className="sm:col-span-3"
                  />
                  <TextField
                    label="SKU"
                    value={v.sku}
                    onChange={(e) => updateVariant(v.key, { sku: e.target.value.toUpperCase() })}
                    error={errors[`variants.${i}.sku`]}
                    placeholder={details.name.trim() ? skuPreview[i] : 'Made from the product name'}
                    hint={v.sku.trim() ? 'Your own code. It must not be used by another product.' : 'Made for you when you save. Type your own to change it.'}
                    className="sm:col-span-3"
                  />
                  <TextField
                    label="Price"
                    required
                    prefix="₹"
                    inputMode="decimal"
                    value={v.price}
                    onChange={(e) => updateVariant(v.key, { price: e.target.value })}
                    error={errors[`variants.${i}.price`]}
                    placeholder="499"
                    className="sm:col-span-2"
                  />
                  <TextField
                    label="Compare-at price"
                    prefix="₹"
                    inputMode="decimal"
                    value={v.compareAt}
                    onChange={(e) => updateVariant(v.key, { compareAt: e.target.value })}
                    error={errors[`variants.${i}.compareAtPrice`]}
                    hint="Shown struck through."
                    className="sm:col-span-2"
                  />
                  <TextField
                    label="Stock"
                    type="number"
                    min={0}
                    value={v.stock}
                    onChange={(e) => updateVariant(v.key, { stock: e.target.value })}
                    error={errors[`variants.${i}.stock`]}
                    className="sm:col-span-2"
                  />
                  <TextField
                    label="Options"
                    value={v.options}
                    onChange={(e) => updateVariant(v.key, { options: e.target.value })}
                    placeholder="Colour: Mustard, Size: Large"
                    hint="Optional. Comma-separated name: value pairs."
                    className="sm:col-span-6"
                  />
                </div>
              </div>
            ))}
          </div>
          {errors.variants && <p className="px-6 pb-4 text-xs text-danger">{errors.variants}</p>}
        </Card>

        <Card>
          <CardHeader
            title="Images"
            subtitle="Image links, in display order. The first one is the thumbnail."
            action={
              <Button variant="secondary" size="sm" icon={<ImagePlus className="w-3.5 h-3.5" />} onClick={() => setImages((r) => [...r, newImage()])}>
                Add image
              </Button>
            }
          />
          <div className="divide-y divide-line">
            {images.map((img, i) => (
              <div key={img.key} className="px-5 sm:px-6 py-4 flex gap-4 items-start">
                <div className="w-16 h-16 rounded-md border border-line bg-brand-soft overflow-hidden shrink-0 mt-6">
                  {img.url.startsWith('http') && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img.url} alt="" className="w-full h-full object-cover" />
                  )}
                </div>
                <div className="grid sm:grid-cols-2 gap-4 flex-1">
                  <TextField
                    label={`Image ${i + 1} URL`}
                    type="url"
                    value={img.url}
                    onChange={(e) => updateImage(img.key, { url: e.target.value })}
                    error={errors[`images.${i}.url`]}
                    placeholder="https://…"
                  />
                  <TextField label="Alt text" value={img.alt} maxLength={200} onChange={(e) => updateImage(img.key, { alt: e.target.value })} placeholder="What the photo shows" />
                </div>
                <button
                  type="button"
                  onClick={() => setImages((rows) => rows.filter((r) => r.key !== img.key))}
                  aria-label={`Remove image ${i + 1}`}
                  className="mt-7 p-2 rounded-lg text-danger hover:bg-danger-soft cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {images.length === 0 && <p className="px-6 py-5 text-sm text-muted">No images. You can add them later too.</p>}
          </div>
        </Card>

        <div className="flex justify-end gap-2">
          <LinkButton href="/products" variant="secondary">
            Discard
          </LinkButton>
          <Button type="submit" isLoading={saving}>
            Create product
          </Button>
        </div>
      </div>
    </form>
  );
}
