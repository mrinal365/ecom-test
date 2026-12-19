'use client';

import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { Pencil, Plus, TicketPercent, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FilterSelect, SelectField, TextField, Toggle } from '@/components/ui/Field';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { SearchFilter } from '@/components/ui/SearchFilter';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { useApi } from '@/hooks/useApi';
import { useQueryParams } from '@/hooks/useQueryParams';
import { date, fromLocalInput, money, num, paiseToRupees, rupeesToPaise, toLocalInput } from '@/lib/format';
import type { Tone } from '@/lib/status';
import type { Coupon } from '@/lib/types';
import { DomainError, errorMessage } from '@/lib/errors';
import { type CouponInput, createCoupon, deleteCoupon, listCoupons, updateCoupon } from '@/services/couponsService';

const DEFAULTS = { q: '', active: '', page: '1' };

function describe(c: Coupon) {
  const off = c.type === 'percentage' ? `${c.value}% off` : `${money(c.value, { whole: true })} off`;
  const cap = c.type === 'percentage' && c.maxDiscount ? `, up to ${money(c.maxDiscount, { whole: true })}` : '';
  const min = c.minOrderAmount ? ` on orders over ${money(c.minOrderAmount, { whole: true })}` : '';
  return `${off}${cap}${min}`;
}

/** What a customer would see right now, from the flags and the dates. */
function liveState(c: Coupon): { label: string; style: Tone } {
  const now = Date.now();
  if (!c.isActive) return { label: 'Paused', style: 'neutral' };
  if (c.expiresAt && new Date(c.expiresAt).getTime() < now) return { label: 'Expired', style: 'neutral' };
  if (c.startsAt && new Date(c.startsAt).getTime() > now) return { label: 'Scheduled', style: 'progress' };
  if (c.usageLimit !== null && c.usedCount >= c.usageLimit) return { label: 'Used up', style: 'bad' };
  return { label: 'Live', style: 'good' };
}

function CouponDialog({ coupon, onClose, onSaved }: { coupon: Coupon | null; onClose: () => void; onSaved: () => void }) {
  const [code, setCode] = useState(coupon?.code ?? '');
  const [description, setDescription] = useState(coupon?.description ?? '');
  const [type, setType] = useState<Coupon['type']>(coupon?.type ?? 'percentage');
  const [value, setValue] = useState(coupon ? (coupon.type === 'percentage' ? String(coupon.value) : paiseToRupees(coupon.value)) : '');
  const [minOrder, setMinOrder] = useState(paiseToRupees(coupon?.minOrderAmount || null));
  const [maxDiscount, setMaxDiscount] = useState(paiseToRupees(coupon?.maxDiscount));
  const [usageLimit, setUsageLimit] = useState(coupon?.usageLimit != null ? String(coupon.usageLimit) : '');
  const [perUser, setPerUser] = useState(String(coupon?.perUserLimit ?? 1));
  const [startsAt, setStartsAt] = useState(toLocalInput(coupon?.startsAt));
  const [expiresAt, setExpiresAt] = useState(toLocalInput(coupon?.expiresAt));
  const [isActive, setActive] = useState(coupon?.isActive ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = type === 'percentage' ? Number.parseInt(value, 10) : rupeesToPaise(value);
    if (!amount || amount <= 0) return setErrors({ value: type === 'percentage' ? 'Enter a percentage, 1–100' : 'Enter an amount in rupees' });

    const body: CouponInput = {
      code: code.trim(),
      description: description.trim() || null,
      type,
      value: amount,
      minOrderAmount: rupeesToPaise(minOrder) ?? 0,
      maxDiscount: type === 'percentage' ? rupeesToPaise(maxDiscount) : null,
      usageLimit: usageLimit ? Number.parseInt(usageLimit, 10) : null,
      perUserLimit: Number.parseInt(perUser, 10) || 1,
      startsAt: fromLocalInput(startsAt),
      expiresAt: fromLocalInput(expiresAt),
      isActive,
    };

    setSaving(true);
    setErrors({});
    try {
      if (coupon) await updateCoupon(coupon.id, body);
      else await createCoupon(body);
      toast.success(coupon ? `${body.code} saved` : `${body.code} created`);
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof DomainError && err.code === 'VALIDATION_ERROR') setErrors(err.fieldErrors);
      else if (err instanceof DomainError && err.status === 409) setErrors({ code: err.message });
      else toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={coupon ? `Edit ${coupon.code}` : 'New coupon'}
      description={coupon ? `Used ${num(coupon.usedCount)} times so far.` : 'Customers type the code at checkout.'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="coupon-form" isLoading={saving} disabled={code.trim().length < 3 || !value}>
            {coupon ? 'Save coupon' : 'Create coupon'}
          </Button>
        </>
      }
    >
      <form id="coupon-form" onSubmit={submit} noValidate className="grid sm:grid-cols-2 gap-4">
        <TextField
          label="Code"
          required
          value={code}
          maxLength={32}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s/g, ''))}
          error={errors.code}
          placeholder="e.g. DIWALI15"
          hint="3–32 letters, digits, _ or -"
        />
        <TextField label="Description" value={description} maxLength={300} onChange={(e) => setDescription(e.target.value)} error={errors.description} placeholder="Shown to customers" />
        <SelectField label="Discount type" value={type} onChange={(e) => setType(e.target.value as Coupon['type'])}>
          <option value="percentage">Percentage off</option>
          <option value="fixed">Fixed amount off</option>
        </SelectField>
        <TextField
          label={type === 'percentage' ? 'Percent off' : 'Amount off'}
          required
          prefix={type === 'fixed' ? '₹' : undefined}
          inputMode="decimal"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          error={errors.value}
          placeholder={type === 'percentage' ? '15' : '200'}
        />
        <TextField label="Minimum order" prefix="₹" inputMode="decimal" value={minOrder} onChange={(e) => setMinOrder(e.target.value)} error={errors.minOrderAmount} placeholder="0" />
        {type === 'percentage' ? (
          <TextField
            label="Maximum discount"
            prefix="₹"
            inputMode="decimal"
            value={maxDiscount}
            onChange={(e) => setMaxDiscount(e.target.value)}
            error={errors.maxDiscount}
            hint="Leave empty for no cap."
          />
        ) : (
          <div />
        )}
        <TextField
          label="Total uses"
          type="number"
          min={1}
          value={usageLimit}
          onChange={(e) => setUsageLimit(e.target.value)}
          error={errors.usageLimit}
          hint="Leave empty for unlimited."
        />
        <TextField label="Uses per customer" type="number" min={1} max={100} value={perUser} onChange={(e) => setPerUser(e.target.value)} error={errors.perUserLimit} />
        <TextField label="Starts" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} error={errors.startsAt} hint="Empty = right away." />
        <TextField label="Expires" type="datetime-local" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} error={errors.expiresAt} hint="Empty = never." />
        <div className="sm:col-span-2">
          <Toggle checked={isActive} onChange={setActive} label="Active" description="Pause a coupon without deleting it." />
        </div>
      </form>
    </Modal>
  );
}

export function CouponsClient() {
  const [filters, setFilters] = useQueryParams(DEFAULTS);

  const { data, error, isLoading, reload } = useApi(JSON.stringify(filters), () =>
    listCoupons({
      q: filters.q || undefined,
      isActive: filters.active === 'true' ? true : filters.active === 'false' ? false : undefined,
      page: Number(filters.page) || 1,
      limit: 20,
    }),
  );
  const [dialog, setDialog] = useState<Coupon | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Coupon | null>(null);
  const [busy, setBusy] = useState(false);

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteCoupon(deleting.id);
      toast.success(`${deleting.code} deleted`);
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Coupons"
        subtitle="Discount codes for checkout. Limits and dates are checked when an order uses one."
        actions={
          <Button icon={<Plus className="w-4 h-4" />} onClick={() => setDialog('new')}>
            New coupon
          </Button>
        }
      />

      <Card>
        <div className="flex flex-wrap items-center gap-3 px-5 sm:px-6 py-4 border-b border-line">
          <SearchFilter
            key={filters.q}
            id="coupons-q"
            label="Search coupons"
            value={filters.q}
            placeholder="Search by code"
            onSearch={(q) => setFilters({ q })}
            className="flex-1 min-w-[200px] max-w-sm"
          />
          <FilterSelect aria-label="Active" value={filters.active} onChange={(e) => setFilters({ active: e.target.value })}>
            <option value="">Active and paused</option>
            <option value="true">Active only</option>
            <option value="false">Paused only</option>
          </FilterSelect>
        </div>

        {error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !data ? (
          <TableSkeleton cols={5} />
        ) : data.data.length === 0 ? (
          <EmptyState
            icon={<TicketPercent className="w-5 h-5" />}
            title="No coupons"
            body={filters.q || filters.active ? 'Nothing matches these filters.' : 'Create a code for a festival sale or a first-order welcome.'}
          />
        ) : (
          <>
            <div className={`overflow-x-auto transition-opacity ${isLoading ? 'opacity-60' : ''}`}>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-medium text-subtle border-b border-line">
                    <th className="px-5 sm:px-6 py-3 font-medium">Code</th>
                    <th className="px-3 py-3 font-medium">Discount</th>
                    <th className="px-3 py-3 font-medium">Used</th>
                    <th className="px-3 py-3 font-medium">Valid</th>
                    <th className="px-3 py-3 font-medium">State</th>
                    <th className="px-5 sm:px-6 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.data.map((c) => {
                    const state = liveState(c);
                    return (
                      <tr key={c.id} className="hover:bg-canvas">
                        <td className="px-5 sm:px-6 py-3">
                          <span className="font-mono font-semibold text-ink tracking-wide">{c.code}</span>
                          {c.description && <div className="text-xs text-subtle max-w-[260px] truncate">{c.description}</div>}
                        </td>
                        <td className="px-3 py-3 text-muted">{describe(c)}</td>
                        <td className="px-3 py-3 tnum text-ink whitespace-nowrap">
                          {num(c.usedCount)}
                          {c.usageLimit !== null && <span className="text-subtle"> / {num(c.usageLimit)}</span>}
                          <div className="text-[11px] text-subtle">{c.perUserLimit} per customer</div>
                        </td>
                        <td className="px-3 py-3 text-xs text-muted whitespace-nowrap">
                          {c.startsAt ? date(c.startsAt) : 'Now'} → {c.expiresAt ? date(c.expiresAt) : 'No end'}
                        </td>
                        <td className="px-3 py-3">
                          <Badge tone={state.style}>{state.label}</Badge>
                        </td>
                        <td className="px-5 sm:px-6 py-3">
                          <div className="flex justify-end gap-1">
                            <button type="button" onClick={() => setDialog(c)} aria-label={`Edit ${c.code}`} title="Edit" className="p-2 rounded-lg text-brand hover:bg-brand-soft cursor-pointer">
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button type="button" onClick={() => setDeleting(c)} aria-label={`Delete ${c.code}`} title="Delete" className="p-2 rounded-lg text-danger hover:bg-danger-soft cursor-pointer">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination meta={data.meta} onPage={(p) => setFilters({ page: String(p) })} noun="coupons" />
          </>
        )}
      </Card>

      {dialog && <CouponDialog key={dialog === 'new' ? 'new' : dialog.id} coupon={dialog === 'new' ? null : dialog} onClose={() => setDialog(null)} onSaved={reload} />}

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        isLoading={busy}
        title={`Delete ${deleting?.code ?? 'coupon'}?`}
        confirmLabel="Delete coupon"
        body={
          deleting?.usedCount
            ? `It has been used ${deleting.usedCount} times. Past orders keep their discount. To stop new uses but keep the record, pause it instead.`
            : 'Customers will no longer be able to use this code.'
        }
      />
    </>
  );
}
