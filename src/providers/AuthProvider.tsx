'use client';

import React, { useEffect, useRef } from 'react';
import { restoreSessionApi } from '@/services/authService';
import { useAppDispatch } from '@/store/hooks';
import { signedIn, signedOut } from '@/store/slices/authSlice';

export const NOT_ADMIN_NOTICE = 'This account does not have admin access.';

/** Restores the saved session once on load (the signed-in admin's id in localStorage). */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const started = useRef(false);

  useEffect(() => {
    // Strict Mode runs effects twice in development; restore exactly once.
    if (started.current) return;
    started.current = true;
    restoreSessionApi()
      .then(({ user }) => dispatch(signedIn(user)))
      .catch(() => dispatch(signedOut()));
  }, [dispatch]);

  return <>{children}</>;
}
