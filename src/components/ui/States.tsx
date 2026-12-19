import React from 'react';
import { RotateCw } from 'lucide-react';
import { errorMessage } from '@/lib/errors';
import { Button } from './Button';

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`rounded-md bg-line-soft animate-pulse ${className}`} />;
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  body?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="px-6 py-12 text-center">
      {icon && <div className="text-subtle/70 flex justify-center mb-2 [&_svg]:w-5 [&_svg]:h-5">{icon}</div>}
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      {body && <p className="text-[13px] text-muted mt-1 max-w-sm mx-auto">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="px-6 py-10 text-center">
      <h3 className="text-sm font-semibold text-ink">Could not load this</h3>
      <p className="text-[13px] text-muted mt-1 max-w-md mx-auto">{errorMessage(error)}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry} icon={<RotateCw className="w-3.5 h-3.5" />}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="p-5 space-y-3" aria-label="Loading">
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex gap-4">
          {Array.from({ length: cols }, (_, c) => (
            <Skeleton key={c} className={`h-4 ${c === 0 ? 'w-1/4' : 'flex-1'}`} />
          ))}
        </div>
      ))}
    </div>
  );
}
