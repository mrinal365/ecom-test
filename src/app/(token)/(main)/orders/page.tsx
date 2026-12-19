import { Suspense } from 'react';
import type { Metadata } from 'next';
import { OrdersListClient } from '@/components/orders/OrdersListClient';
import { TableSkeleton } from '@/components/ui/States';

/** Renders only after the client-side admin check; see (token)/layout.tsx. */
export const instant = false;

export const metadata: Metadata = { title: 'Orders' };

export default function OrdersPage() {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <OrdersListClient />
    </Suspense>
  );
}
