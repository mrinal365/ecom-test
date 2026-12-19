import { OverviewClient } from '@/components/dashboard/OverviewClient';

/** Renders only after the client-side admin check; see (token)/layout.tsx. */
export const instant = false;

export default function OverviewPage() {
  return <OverviewClient />;
}
