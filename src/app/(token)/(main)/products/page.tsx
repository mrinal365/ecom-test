import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ProductsListClient } from '@/components/products/ProductsListClient';
import { TableSkeleton } from '@/components/ui/States';

/** Renders only after the client-side admin check; see (token)/layout.tsx. */
export const instant = false;

export const metadata: Metadata = { title: 'Products' };

export default function ProductsPage() {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <ProductsListClient />
    </Suspense>
  );
}
