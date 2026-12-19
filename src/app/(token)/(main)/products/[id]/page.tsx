import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ProductEditClient } from '@/components/products/ProductEditClient';
import { Skeleton } from '@/components/ui/States';

/** Renders only after the client-side admin check; see (token)/layout.tsx. */
export const instant = false;

export const metadata: Metadata = { title: 'Product' };

export default function ProductPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <ProductEditClient />
    </Suspense>
  );
}
