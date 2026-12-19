import type { Metadata } from 'next';
import { CategoriesClient } from '@/components/categories/CategoriesClient';

/** Renders only after the client-side admin check; see (token)/layout.tsx. */
export const instant = false;

export const metadata: Metadata = { title: 'Categories' };

export default function CategoriesPage() {
  return <CategoriesClient />;
}
