import { Suspense } from 'react';
import type { Metadata } from 'next';
import { CouponsClient } from '@/components/coupons/CouponsClient';
import { TableSkeleton } from '@/components/ui/States';

/** Renders only after the client-side admin check; see (token)/layout.tsx. */
export const instant = false;

export const metadata: Metadata = { title: 'Coupons' };

export default function CouponsPage() {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <CouponsClient />
    </Suspense>
  );
}
