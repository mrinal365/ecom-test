'use client';

/**
 * The User guide: the one place to learn the whole store. Topics down the
 * left, one topic at a time, Previous / Next at the bottom. The open topic is
 * in the address (/guide?topic=orders), so a link can point straight at it.
 */
import React, { useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useAppSelector } from '@/store/hooks';
import { TOPICS, type TopicId } from './topics';

export function Guide() {
  const params = useSearchParams();
  const db = useAppSelector((s) => s.db);
  const index = Math.max(
    0,
    TOPICS.findIndex((t) => t.id === (params.get('topic') as TopicId)),
  );
  const topic = TOPICS[index];
  const prev = TOPICS[index - 1];
  const next = TOPICS[index + 1];

  // A new topic starts at the top of the page.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [index]);

  return (
    <div className="grid gap-8 lg:grid-cols-[230px_minmax(0,1fr)] items-start">
      <nav aria-label="Guide topics" className="lg:sticky lg:top-[104px]">
        <p className="text-[13px] font-medium text-ink mb-3">User guide</p>
        <ol className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
          {TOPICS.map((t, i) => {
            const on = i === index;
            return (
              <li key={t.id} className="shrink-0">
                <Link
                  href={`/guide?topic=${t.id}`}
                  aria-current={on ? 'page' : undefined}
                  className={`relative flex items-center gap-3 px-3 h-10 rounded-lg text-[14px] transition-colors ${
                    on ? 'bg-card border border-line text-ink font-medium' : 'text-muted hover:bg-line-soft hover:text-ink border border-transparent'
                  }`}
                >
                  <span className={`text-[12px] tnum ${on ? 'text-accent' : 'text-subtle'}`}>{String(i + 1).padStart(2, '0')}</span>
                  {t.title}
                </Link>
              </li>
            );
          })}
        </ol>
      </nav>

      <article className="min-w-0">
        <header className="flex items-start gap-4 pb-8 mb-10 border-b border-line">
          <span className="w-12 h-12 rounded-xl border border-line bg-card flex items-center justify-center shrink-0">
            <topic.icon className="w-6 h-6 text-ink" strokeWidth={1.6} />
          </span>
          <div>
            <p className="text-[13px] text-subtle tnum">
              Topic {index + 1} of {TOPICS.length}
            </p>
            <h1 className="text-[28px] leading-tight font-semibold tracking-tight text-ink">{topic.title}</h1>
            <p className="mt-1 text-[15px] text-muted">{topic.summary}</p>
          </div>
        </header>

        {topic.render(db)}

        <footer className="mt-14 pt-6 border-t border-line grid grid-cols-2 gap-4">
          {prev ? (
            <Link href={`/guide?topic=${prev.id}`} className="group rounded-lg border border-line bg-card px-5 py-4 hover:border-ink transition-colors">
              <span className="flex items-center gap-1.5 text-[12px] text-subtle">
                <ArrowLeft className="w-3.5 h-3.5" /> Previous
              </span>
              <span className="block mt-0.5 text-[15px] font-semibold text-ink">{prev.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={`/guide?topic=${next.id}`} className="group rounded-lg border border-line bg-card px-5 py-4 text-right hover:border-ink transition-colors">
              <span className="flex items-center justify-end gap-1.5 text-[12px] text-subtle">
                Next <ArrowRight className="w-3.5 h-3.5" />
              </span>
              <span className="block mt-0.5 text-[15px] font-semibold text-ink">{next.title}</span>
            </Link>
          )}
        </footer>
      </article>
    </div>
  );
}
