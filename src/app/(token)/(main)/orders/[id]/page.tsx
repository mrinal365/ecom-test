import { Suspense } from 'react';
import type { Metadata } from 'next';
import { OrderDetailClient } from '@/components/orders/OrderDetailClient';
import { Skeleton } from '@/components/ui/States';

/** Renders only after the client-side admin check; see (token)/layout.tsx. */
export const instant = false;

export const metadata: Metadata = { title: 'Order' };

export default function OrderPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <OrderDetailClient />
    </Suspense>
  );
}
