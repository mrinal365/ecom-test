import { Suspense } from 'react';
import type { Metadata } from 'next';
import { CustomersClient } from '@/components/customers/CustomersClient';
import { TableSkeleton } from '@/components/ui/States';

/** Renders only after the client-side admin check; see (token)/layout.tsx. */
export const instant = false;

export const metadata: Metadata = { title: 'Customers' };

export default function CustomersPage() {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <CustomersClient />
    </Suspense>
  );
}
