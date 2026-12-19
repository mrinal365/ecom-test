import React from 'react';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
  back,
}: {
  /** Small context line above the title (e.g. when an order was placed). */
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-6">
      {back && (
        <Link href={back.href} className="inline-flex items-center gap-0.5 text-[13px] text-subtle hover:text-ink mb-2 -ml-0.5">
          <ChevronLeft className="w-4 h-4" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div className="min-w-0">
          {eyebrow && <p className="text-[13px] text-subtle mb-0.5">{eyebrow}</p>}
          <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
          {subtitle && <div className="text-sm text-muted mt-1">{subtitle}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
      </div>
    </div>
  );
}
