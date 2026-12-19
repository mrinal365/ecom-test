import React from 'react';
import { Check, X } from 'lucide-react';
import { dateTime } from '@/lib/format';
import { FULFILMENT_STEPS, ORDER_STATUS_LABEL } from '@/lib/status';
import type { OrderDetail, OrderStatus } from '@/lib/types';

/** When each step was reached, read from the status history. */
function reachedAt(order: OrderDetail): Partial<Record<OrderStatus, string>> {
  const out: Partial<Record<OrderStatus, string>> = {};
  for (const h of order.history) if (!out[h.to]) out[h.to] = h.at;
  return out;
}

export function OrderProgress({ order }: { order: OrderDetail }) {
  if (order.status === 'cancelled') {
    return (
      <div className="flex items-start gap-3 text-sm">
        <span className="w-6 h-6 rounded-full bg-danger text-white flex items-center justify-center shrink-0">
          <X className="w-4 h-4" />
        </span>
        <div>
          <p className="font-medium text-ink">Cancelled {dateTime(order.cancelledAt)}</p>
          {order.cancelReason && <p className="text-subtle text-[13px] mt-0.5">Reason: {order.cancelReason}</p>}
        </div>
      </div>
    );
  }

  const at = reachedAt(order);
  const current = order.status === 'pending_payment' ? -1 : FULFILMENT_STEPS.indexOf(order.status);

  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="Fulfilment progress">
      {FULFILMENT_STEPS.map((step, i) => {
        const done = i <= current;
        const isCurrent = i === current;
        return (
          <li key={step} className="relative flex flex-col items-center text-center" aria-current={isCurrent ? 'step' : undefined}>
            {i > 0 && (
              <span
                className={`absolute top-3.5 right-1/2 w-full h-0.5 -z-0 ${i <= current ? 'bg-brand' : 'bg-line'}`}
                aria-hidden
              />
            )}
            <span
              className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold border-2 ${
                done ? 'bg-brand border-brand text-white' : 'bg-card border-line-strong text-subtle'
              } ${isCurrent ? 'ring-4 ring-black/5' : ''}`}
            >
              {done ? <Check className="w-3.5 h-3.5" /> : i + 1}
            </span>
            <span className={`mt-2 text-[11px] sm:text-xs font-semibold ${done ? 'text-ink' : 'text-subtle'}`}>
              {ORDER_STATUS_LABEL[step]}
            </span>
            <span className="text-[10.5px] text-subtle hidden sm:block">{at[step] ? dateTime(at[step]) : ' '}</span>
          </li>
        );
      })}
    </ol>
  );
}
