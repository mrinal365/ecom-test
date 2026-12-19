import React from 'react';
import { AdminGuard } from '@/components/shell/AdminGuard';

/**
 * Everything under (token) needs a signed-in admin. The session is restored in
 * the browser, so navigations into the dashboard may wait on it: opt this
 * segment out of instant-navigation validation.
 */
export const instant = false;

export default function TokenLayout({ children }: { children: React.ReactNode }) {
  return <AdminGuard>{children}</AdminGuard>;
}
