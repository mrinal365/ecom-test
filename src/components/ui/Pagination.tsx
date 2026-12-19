import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { num } from '@/lib/format';
import type { PageMeta } from '@/lib/types';

export function Pagination({ meta, onPage, noun = 'results' }: { meta: PageMeta; onPage: (page: number) => void; noun?: string }) {
  const first = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const last = Math.min(meta.page * meta.limit, meta.total);
  const btn =
    'inline-flex items-center justify-center w-8 h-8 rounded-md border border-line-strong bg-white text-muted hover:bg-canvas hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer';

  return (
    <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-line text-[13px] text-subtle">
      <span className="tnum">
        {first}–{last} of {num(meta.total)} {noun}
      </span>
      <div className="flex items-center gap-1.5">
        <button type="button" className={btn} aria-label="Previous page" disabled={!meta.hasPrevPage} onClick={() => onPage(meta.page - 1)}>
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button type="button" className={btn} aria-label="Next page" disabled={!meta.hasNextPage} onClick={() => onPage(meta.page + 1)}>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
