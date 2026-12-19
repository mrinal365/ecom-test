import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Guide } from '@/components/guide/Guide';

/** Renders only after the client-side admin check; see (token)/layout.tsx. */
export const instant = false;

export const metadata: Metadata = { title: 'User guide' };

export default function GuidePage() {
  return (
    <Suspense fallback={null}>
      <Guide />
    </Suspense>
  );
}
