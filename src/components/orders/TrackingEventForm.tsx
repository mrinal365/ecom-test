'use client';

import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { Radio } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField } from '@/components/ui/Field';
import { fromLocalInput } from '@/lib/format';
import { ORDER_STATUS_LABEL, SHIPMENT_STATUS_LABEL, nextShipmentStatuses } from '@/lib/status';
import type { OrderStatus, Shipment, ShipmentStatus } from '@/lib/types';
import { errorMessage } from '@/lib/errors';
import { addShipmentEvent, simulateCourierEvent } from '@/services/ordersService';

function advancedMessage(to: OrderStatus[]) {
  return to.length ? ` Order moved to ${to.map((s) => ORDER_STATUS_LABEL[s]).join(' → ')}.` : '';
}

/**
 * Record a courier scan: either typed in by the admin (read off the courier's
 * panel), or played as if the courier sent it (the lenient courier path: late or illegal scans are kept but not applied).
 * The order follows the shipment automatically (picked up → Shipped, etc.).
 */
export function TrackingEventForm({ orderId, shipment, onSaved }: { orderId: string; shipment: Shipment; onSaved: () => void }) {
  const options = nextShipmentStatuses(shipment.status);
  const [status, setStatus] = useState<ShipmentStatus | ''>('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [occurredAt, setOccurredAt] = useState('');
  const [busy, setBusy] = useState<'event' | 'simulate' | null>(null);

  if (options.length === 0) {
    return <p className="text-sm text-muted">The shipment is delivered; no further events can be added.</p>;
  }

  const selected = status && options.includes(status) ? status : options[0];

  const payload = () => ({
    status: selected,
    location: location.trim() || undefined,
    description: description.trim() || undefined,
    occurredAt: fromLocalInput(occurredAt) ?? undefined,
  });

  const reset = () => {
    setStatus('');
    setLocation('');
    setDescription('');
    setOccurredAt('');
  };

  const record = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('event');
    try {
      const { result } = await addShipmentEvent(orderId, payload());
      if (result.applied) toast.success(`${SHIPMENT_STATUS_LABEL[result.shipmentStatus]} recorded.${advancedMessage(result.orderAdvancedTo)}`);
      else toast.info('Event saved to the history, but it was older than the latest scan so the status did not change.');
      reset();
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const simulate = async () => {
    setBusy('simulate');
    try {
      const { webhook } = await simulateCourierEvent(orderId, payload());
      toast.success(`Courier scan ${webhook.applied ? 'applied' : 'stored, not applied'}.${advancedMessage(webhook.orderAdvancedTo)}`);
      reset();
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <form onSubmit={record} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <SelectField label="New tracking status" value={selected} onChange={(e) => setStatus(e.target.value as ShipmentStatus)}>
          {options.map((s) => (
            <option key={s} value={s}>
              {SHIPMENT_STATUS_LABEL[s]}
            </option>
          ))}
        </SelectField>
        <TextField label="Location" value={location} maxLength={120} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Coimbatore Hub" />
        <TextField
          label="Description"
          value={description}
          maxLength={300}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g. Arrived at sorting hub"
        />
        <TextField
          label="When it happened"
          type="datetime-local"
          value={occurredAt}
          onChange={(e) => setOccurredAt(e.target.value)}
          hint="Leave empty for now."
        />
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={simulate}
          isLoading={busy === 'simulate'}
          disabled={busy !== null}
          icon={<Radio className="w-3.5 h-3.5" />}
          title="Records this scan as if the courier sent it: a late or out-of-order scan is kept but does not change the status"
        >
          Simulate courier scan
        </Button>
        <Button type="submit" isLoading={busy === 'event'} disabled={busy !== null}>
          Add tracking event
        </Button>
      </div>
    </form>
  );
}
