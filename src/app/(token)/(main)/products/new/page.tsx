import type { Metadata } from 'next';
import { NewProductClient } from '@/components/products/NewProductClient';

/** Renders only after the client-side admin check; see (token)/layout.tsx. */
export const instant = false;

export const metadata: Metadata = { title: 'New product' };

export default function NewProductPage() {
  return <NewProductClient />;
}
