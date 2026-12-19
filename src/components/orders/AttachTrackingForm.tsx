'use client';

import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField } from '@/components/ui/Field';
import { fromLocalInput, toLocalInput } from '@/lib/format';
import type { Carrier, Shipment } from '@/lib/types';
import { DomainError, errorMessage } from '@/lib/errors';
import { attachShipment } from '@/services/ordersService';

/**
 * Attach courier tracking to an order, or correct it. The same PUT does both;
 * correcting keeps the event history and logs the change.
 */
export function AttachTrackingForm({
  orderId,
  carriers,
  existing,
  onSaved,
  onCancel,
}: {
  orderId: string;
  carriers: Carrier[];
  existing?: Shipment | null;
  onSaved: (s: Shipment) => void;
  onCancel?: () => void;
}) {
  const [carrier, setCarrier] = useState(existing?.carrier ?? carriers[0]?.code ?? '');
  const [carrierName, setCarrierName] = useState(existing?.carrier === 'other' ? existing.carrierName : '');
  const [trackingNumber, setTrackingNumber] = useState(existing?.trackingNumber ?? '');
  const [trackingUrl, setTrackingUrl] = useState(existing?.trackingUrl ?? '');
  const [eta, setEta] = useState(toLocalInput(existing?.estimatedDeliveryAt));
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const shipment = await attachShipment(orderId, {
        carrier,
        carrierName: carrier === 'other' ? carrierName.trim() : undefined,
        trackingNumber: trackingNumber.trim(),
        trackingUrl: trackingUrl.trim() || null,
        estimatedDeliveryAt: fromLocalInput(eta),
        note: note.trim() || undefined,
      });
      toast.success(existing ? 'Tracking details updated' : `Tracking attached: ${shipment.carrierName} ${shipment.trackingNumber}`);
      onSaved(shipment);
    } catch (err) {
      if (err instanceof DomainError && err.code === 'VALIDATION_ERROR') setErrors(err.fieldErrors);
      else if (err instanceof DomainError && err.code === 'TRACKING_NUMBER_TAKEN') setErrors({ trackingNumber: err.message });
      else toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid sm:grid-cols-2 gap-4">
        <SelectField label="Courier" required value={carrier} onChange={(e) => setCarrier(e.target.value)} error={errors.carrier}>
          {carriers.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </SelectField>
        {carrier === 'other' && (
          <TextField
            label="Courier name"
            required
            value={carrierName}
            onChange={(e) => setCarrierName(e.target.value)}
            error={errors.carrierName}
            placeholder="e.g. Professional Couriers"
          />
        )}
        <TextField
          label="Tracking number"
          required
          value={trackingNumber}
          onChange={(e) => setTrackingNumber(e.target.value.toUpperCase())}
          error={errors.trackingNumber}
          placeholder="e.g. DL4827301956"
          hint="4–40 letters, digits or -"
        />
        <TextField
          label="Tracking link"
          type="url"
          value={trackingUrl}
          onChange={(e) => setTrackingUrl(e.target.value)}
          error={errors.trackingUrl}
          placeholder="https://…"
          hint="Shown to the customer. Copy it from the courier's panel."
        />
        <TextField
          label="Expected delivery"
          type="datetime-local"
          value={eta}
          onChange={(e) => setEta(e.target.value)}
          error={errors.estimatedDeliveryAt}
        />
        {!existing && (
          <TextField
            label="Note"
            value={note}
            maxLength={300}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Handed over for pickup"
          />
        )}
      </div>
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
        )}
        <Button type="submit" isLoading={saving} disabled={!trackingNumber.trim() || (carrier === 'other' && !carrierName.trim())}>
          {existing ? 'Save tracking' : 'Attach tracking'}
        </Button>
      </div>
    </form>
  );
}
