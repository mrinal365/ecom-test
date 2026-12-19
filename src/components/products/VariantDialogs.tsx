'use client';

import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/Button';
import { TextField, Toggle } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { formatAttributes, parseAttributes } from '@/lib/attributes';
import { num, paiseToRupees, rupeesToPaise } from '@/lib/format';
import type { Variant } from '@/lib/types';
import { DomainError, errorMessage } from '@/lib/errors';
import { addVariant, adjustStock, suggestSkuFor, updateVariant } from '@/services/productsService';

/** Add a variant, or edit one (SKU, name, prices, options, active). */
export function VariantDialog({
  productId,
  variant,
  open,
  onClose,
  onSaved,
}: {
  productId: string;
  variant: Variant | null;
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(variant?.name ?? '');
  const [sku, setSku] = useState(variant?.sku ?? '');
  const [price, setPrice] = useState(paiseToRupees(variant?.price));
  const [compareAt, setCompareAt] = useState(paiseToRupees(variant?.compareAtPrice));
  const [stock, setStock] = useState('0');
  const [options, setOptions] = useState(formatAttributes(variant?.attributes));
  const [isActive, setActive] = useState(variant?.isActive ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const pricePaise = rupeesToPaise(price);
    const comparePaise = compareAt ? rupeesToPaise(compareAt) : null;
    if (pricePaise === null) return setErrors({ price: 'Enter a price in rupees' });
    if (compareAt && comparePaise === null) return setErrors({ compareAtPrice: 'Enter an amount in rupees' });

    setSaving(true);
    setErrors({});
    try {
      const body = {
        name: name.trim() || 'Default',
        sku: sku.trim() || undefined,
        price: pricePaise,
        compareAtPrice: comparePaise,
        attributes: parseAttributes(options) ?? {},
        isActive,
      };
      if (variant) await updateVariant(productId, variant.id, body);
      else await addVariant(productId, { ...body, stock: Number.parseInt(stock, 10) || 0 });
      toast.success(variant ? 'Variant saved' : 'Variant added');
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof DomainError && err.code === 'VALIDATION_ERROR') setErrors(err.fieldErrors);
      else if (err instanceof DomainError && err.code === 'SKU_TAKEN') setErrors({ sku: err.message });
      else toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={variant ? `Edit ${variant.name}` : 'Add variant'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="variant-form" isLoading={saving}>
            {variant ? 'Save variant' : 'Add variant'}
          </Button>
        </>
      }
    >
      <form id="variant-form" onSubmit={submit} noValidate className="grid sm:grid-cols-2 gap-4">
        <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} placeholder="e.g. Large · Mustard" />
        <TextField
          label="SKU"
          value={sku}
          onChange={(e) => setSku(e.target.value.toUpperCase())}
          error={errors.sku}
          placeholder={variant ? variant.sku : suggestSkuFor(productId)}
          hint={variant ? 'Leave as is to keep the current code.' : sku.trim() ? 'Your own code. It must not be used by another product.' : 'Made for you when you save. Type your own to change it.'}
        />
        <TextField label="Price" required prefix="₹" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} error={errors.price} />
        <TextField
          label="Compare-at price"
          prefix="₹"
          inputMode="decimal"
          value={compareAt}
          onChange={(e) => setCompareAt(e.target.value)}
          error={errors.compareAtPrice}
          hint="Leave empty for no strike-through price."
        />
        {!variant && (
          <TextField label="Opening stock" type="number" min={0} value={stock} onChange={(e) => setStock(e.target.value)} error={errors.stock} />
        )}
        <TextField
          label="Options"
          value={options}
          onChange={(e) => setOptions(e.target.value)}
          placeholder="Colour: Mustard, Size: Large"
          className={variant ? 'sm:col-span-2' : ''}
        />
        <div className="sm:col-span-2">
          <Toggle checked={isActive} onChange={setActive} label="Active" description="Inactive variants cannot be bought but stay on past orders." />
        </div>
      </form>
    </Modal>
  );
}

type StockMode = 'add' | 'remove' | 'set';

/** Stock change with a reason: relative (received / written off) or a recount. */
export function StockDialog({
  productId,
  variant,
  open,
  onClose,
  onSaved,
}: {
  productId: string;
  variant: Variant;
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [mode, setMode] = useState<StockMode>('add');
  const [qty, setQty] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const n = Number.parseInt(qty, 10);
  const valid = Number.isInteger(n) && n >= 0 && (mode === 'set' || n > 0);
  const after = !valid ? null : mode === 'add' ? variant.stock + n : mode === 'remove' ? variant.stock - n : n;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setSaving(true);
    try {
      const body = mode === 'set' ? { set: n } : { delta: mode === 'add' ? n : -n };
      const updated = await adjustStock(productId, variant.id, { ...body, reason: reason.trim() || undefined });
      toast.success(`${variant.name}: ${num(updated.stock)} in stock`);
      onSaved();
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const modes: { key: StockMode; label: string }[] = [
    { key: 'add', label: 'Received' },
    { key: 'remove', label: 'Remove' },
    { key: 'set', label: 'Recount' },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Adjust stock"
      description={`${variant.name} · ${variant.sku} · ${num(variant.stock)} in stock now`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="stock-form" isLoading={saving} disabled={!valid || (after !== null && after < 0)}>
            Save stock
          </Button>
        </>
      }
    >
      <form id="stock-form" onSubmit={submit} className="space-y-4">
        <div role="radiogroup" aria-label="Change type" className="grid grid-cols-3 gap-0.5 rounded-md bg-line-soft p-0.5">
          {modes.map((m) => (
            <button
              key={m.key}
              type="button"
              role="radio"
              aria-checked={mode === m.key}
              onClick={() => setMode(m.key)}
              className={`h-7 rounded text-[13px] font-medium cursor-pointer ${mode === m.key ? 'bg-white text-ink shadow-xs' : 'text-subtle hover:text-ink'}`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <TextField
          label={mode === 'set' ? 'Counted on the shelf' : mode === 'add' ? 'Units received' : 'Units to remove'}
          type="number"
          min={0}
          required
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          error={after !== null && after < 0 ? `Only ${variant.stock} in stock` : undefined}
          hint={after !== null && after >= 0 ? `Stock becomes ${num(after)}` : undefined}
        />
        <TextField
          label="Reason"
          value={reason}
          maxLength={200}
          onChange={(e) => setReason(e.target.value)}
          placeholder={mode === 'remove' ? 'e.g. Damaged in workshop' : mode === 'set' ? 'e.g. Monthly recount' : 'e.g. New batch from artisan'}
        />
      </form>
    </Modal>
  );
}
