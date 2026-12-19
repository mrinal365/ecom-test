'use client';

import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { ArrowRight, Info } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField } from '@/components/ui/Field';
import { ORDER_STATUS_LABEL } from '@/lib/status';
import type { OrderDetail, OrderStatus } from '@/lib/types';
import { errorMessage } from '@/lib/errors';
import { updateOrderStatus } from '@/services/ordersService';

const HELP: Partial<Record<OrderStatus, string>> = {
  processing: 'Being packed. Use this once the order is picked off the shelf.',
  shipped: 'Handed to a courier. If you have a tracking number, attach it under Courier tracking instead.',
  out_for_delivery: 'With the delivery agent today.',
  delivered: 'Reached the customer. This closes the order.',
};

/** Option A: move the order to its next status by hand, with an optional note. */
export function ManualStatusForm({ order, onUpdated }: { order: OrderDetail; onUpdated: (o: OrderDetail) => void }) {
  const options = order.actions.nextStatuses.filter((s) => s !== 'cancelled');
  const [status, setStatus] = useState<OrderStatus | ''>(options[0] ?? '');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  if (order.status === 'pending_payment') {
    return (
      <p className="flex gap-2 text-sm text-muted">
        <Info className="w-4 h-4 mt-0.5 shrink-0 text-subtle" />
        This order is waiting for payment. It moves to Paid on its own when the payment provider confirms it.
      </p>
    );
  }

  if (options.length === 0) {
    return (
      <p className="flex gap-2 text-sm text-muted">
        <Info className="w-4 h-4 mt-0.5 shrink-0 text-subtle" />
        {order.status === 'delivered' ? 'This order is delivered. There is nothing left to update.' : 'This order is closed.'}
      </p>
    );
  }

  const selected = status || options[0];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateOrderStatus(order.id, selected, note.trim());
      toast.success(`Order marked ${ORDER_STATUS_LABEL[updated.status].toLowerCase()}`);
      setNote('');
      setStatus('');
      onUpdated(updated);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <SelectField
          label="Move to"
          value={selected}
          onChange={(e) => setStatus(e.target.value as OrderStatus)}
          hint={HELP[selected]}
        >
          {options.map((s) => (
            <option key={s} value={s}>
              {ORDER_STATUS_LABEL[s]}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Note for the history"
          value={note}
          maxLength={300}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Packed at Kochi workshop"
          hint="Optional. Shown on the order timeline."
        />
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-subtle">
          {ORDER_STATUS_LABEL[order.status]} <ArrowRight className="inline w-3 h-3" /> {ORDER_STATUS_LABEL[selected]}
        </span>
        <Button type="submit" isLoading={saving}>
          Update status
        </Button>
      </div>
    </form>
  );
}
