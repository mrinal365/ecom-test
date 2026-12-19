'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { useHydrated } from '@/hooks/useHydrated';
import { NOT_ADMIN_NOTICE } from '@/providers/AuthProvider';
import { DomainError, errorMessage } from '@/lib/errors';
import { loginApi, logoutApi } from '@/services/authService';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { noticeShown, signedIn } from '@/store/slices/authSlice';

/** Only same-app paths are accepted as a post-login destination. */
function safeNext(): string {
  const next = new URLSearchParams(window.location.search).get('next');
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
}

export function LoginForm() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const hydrated = useHydrated();
  const storeStatus = useAppSelector((s) => s.auth.status);
  const status = hydrated ? storeStatus : 'checking';
  const notice = useAppSelector((s) => (hydrated ? s.auth.notice : null));

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Already signed in (e.g. the cookie restored a session): go straight in.
  useEffect(() => {
    if (status === 'signedIn') router.replace(safeNext());
  }, [status, router]);

  // Why the previous session ended (expired, not an admin) shows until the next attempt.
  const shownError = error ?? notice;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (notice) dispatch(noticeShown());
    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      const { user } = await loginApi(email, password);
      if (user.role !== 'admin') {
        await logoutApi();
        setError(NOT_ADMIN_NOTICE);
        return;
      }
      dispatch(signedIn(user));
      router.replace(safeNext());
    } catch (err) {
      if (err instanceof DomainError && err.code === 'VALIDATION_ERROR') setFieldErrors(err.fieldErrors);
      else setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-[360px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/logo.png" alt="Everything Homemadee" className="h-12 w-auto mb-6" />

      <h1 className="text-xl font-semibold tracking-tight text-ink">Sign in to the dashboard</h1>
      <p className="text-sm text-muted mt-1 mb-6">Use the email and password of an admin account.</p>

      {status === 'checking' ? (
        <div className="flex items-center gap-2 text-sm text-muted py-6">
          <Loader2 className="w-4 h-4 animate-spin" /> Checking for an existing session…
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {shownError && (
            <div role="alert" className="flex gap-2 px-3 py-2.5 rounded-md bg-danger-soft text-[13px] text-danger">
              <Lock className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{shownError}</span>
            </div>
          )}

          <TextField
            label="Email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
            placeholder="aman@google.com"
          />

          <div className="relative">
            <TextField
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
              style={{ paddingRight: 40 }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-1.5 top-[27px] p-1.5 rounded-md text-subtle hover:text-ink cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <Button type="submit" className="w-full" isLoading={submitting} disabled={!email || !password}>
            Sign in
          </Button>
        </form>
      )}

      <p className="text-xs text-subtle mt-6 leading-relaxed">
        Customers sign in on the storefront. Admin rights are granted from <span className="font-medium text-muted">Customers</span>{' '}
        by an existing admin.
      </p>
    </div>
  );
}
