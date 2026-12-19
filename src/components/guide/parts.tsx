'use client';

/** Building blocks of the User guide: annotated screenshots, click paths, task cards, rules. */
import React, { useState } from 'react';
import { ChevronRight, MousePointerClick } from 'lucide-react';
import { SHOTS, type ShotName } from './shots';

export type Icon = React.ComponentType<{ className?: string; strokeWidth?: number }>;

/** A numbered marker, used on screenshots and inside step text. */
export function PinNo({ n, active = false, size = 'md' }: { n: number; active?: boolean; size?: 'sm' | 'md' }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full font-semibold tnum shrink-0 transition-colors ${
        size === 'sm' ? 'w-5 h-5 text-[11px]' : 'w-6 h-6 text-[12px]'
      } ${active ? 'bg-accent text-white' : 'bg-ink text-white'}`}
    >
      {n}
    </span>
  );
}

export type Legend = [key: string, title: string, text: string][];

/**
 * A real screenshot of the screen, with a numbered pin on each part and a key
 * beside it. Hovering a pin or a key entry outlines that part.
 */
export function Screen({ shot, legend, caption }: { shot: ShotName; legend: Legend; caption?: string }) {
  const s = SHOTS[shot];
  const [hover, setHover] = useState<string | null>(null);
  return (
    <figure className="space-y-5">
      {/* Shown at up to its real size, so the screen stays readable; dialogs stay dialog-sized. */}
      <div className="rounded-lg border border-line bg-canvas overflow-hidden shadow-sm" style={{ maxWidth: s.width }}>
        <div className="relative" style={{ aspectRatio: `${s.width} / ${s.height}` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.src} alt={caption ?? ''} className="absolute inset-0 w-full h-full select-none" draggable={false} />
          {legend.map(([key], i) => {
            const p = (s.pins as Record<string, { x: number; y: number; w: number; h: number }>)[key];
            if (!p) return null;
            const on = hover === key;
            return (
              <React.Fragment key={key}>
                <span
                  className={`absolute rounded-md pointer-events-none transition-opacity ${on ? 'opacity-100' : 'opacity-0'}`}
                  style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${p.w}%`, height: `${p.h}%`, boxShadow: '0 0 0 2px #5A340F, 0 0 0 9999px rgba(10,10,10,0.18)' }}
                  aria-hidden
                />
                <span
                  className="absolute -translate-x-1/2 -translate-y-1/2 cursor-default"
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  onMouseEnter={() => setHover(key)}
                  onMouseLeave={() => setHover(null)}
                >
                  <span className="block rounded-full ring-2 ring-white shadow-sm">
                    <PinNo n={i + 1} active={on} />
                  </span>
                </span>
              </React.Fragment>
            );
          })}
        </div>
      </div>
      <figcaption>
        {caption && <p className="text-[13px] text-subtle mb-3">{caption}</p>}
        <ol className="grid gap-x-4 gap-y-1 sm:grid-cols-2 2xl:grid-cols-3">
          {legend.map(([key, title, text], i) => (
            <li
              key={key}
              onMouseEnter={() => setHover(key)}
              onMouseLeave={() => setHover(null)}
              className={`flex gap-3 rounded-md px-2.5 py-2 transition-colors ${hover === key ? 'bg-line-soft' : ''}`}
            >
              <PinNo n={i + 1} active={hover === key} size="sm" />
              <span className="min-w-0">
                <span className="block text-[14px] font-semibold text-ink leading-snug">{title}</span>
                <span className="block text-[13px] leading-relaxed text-muted">{text}</span>
              </span>
            </li>
          ))}
        </ol>
      </figcaption>
    </figure>
  );
}

/** Where to click, in order: Sidebar → Orders → Open the order → … */
export function Path({ steps }: { steps: string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <MousePointerClick className="w-4 h-4 text-accent mr-0.5" strokeWidth={1.8} aria-label="Go to" />
      {steps.map((s, i) => (
        <React.Fragment key={`${s}-${i}`}>
          {i > 0 && <ChevronRight className="w-3.5 h-3.5 text-subtle" aria-hidden />}
          <span className={`px-2 py-0.5 rounded text-[13px] font-medium ${i === steps.length - 1 ? 'bg-ink text-white' : 'bg-line-soft text-ink'}`}>
            {s}
          </span>
        </React.Fragment>
      ))}
    </div>
  );
}

export interface Step {
  text: React.ReactNode;
  /** Pin number on the screenshot this step points at. */
  pin?: number;
}

/** One job, start to finish: what it is for, the click path, then the steps. */
export function Task({ title, why, path, steps, result }: { title: string; why?: string; path: string[]; steps: Step[]; result?: string }) {
  return (
    <div className="rounded-lg border border-line bg-card p-5 sm:p-6">
      <p className="text-[16px] font-semibold text-ink">{title}</p>
      {why && <p className="mt-1 text-[14px] text-muted">{why}</p>}
      <div className="mt-4">
        <Path steps={path} />
      </div>
      <ol className="mt-5 space-y-3">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-3">
            <span className="w-6 h-6 rounded-md border border-line-strong text-[12px] font-semibold text-ink flex items-center justify-center shrink-0 tnum">
              {i + 1}
            </span>
            <span className="text-[14px] leading-relaxed text-ink pt-0.5">
              {s.text}
              {s.pin !== undefined && (
                <span className="inline-flex align-middle ml-1.5">
                  <PinNo n={s.pin} size="sm" />
                </span>
              )}
            </span>
          </li>
        ))}
      </ol>
      {result && (
        <p className="mt-5 pt-4 border-t border-line text-[13px] text-muted">
          <span className="font-semibold text-ink">Result: </span>
          {result}
        </p>
      )}
    </div>
  );
}

export function Tasks({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 xl:grid-cols-2">{children}</div>;
}

/** A rule of the store, with its reason. */
export function Rule({ icon: I, rule, why, warn = false }: { icon: Icon; rule: string; why: string; warn?: boolean }) {
  return (
    <div className={`h-full rounded-lg border bg-card p-5 ${warn ? 'border-danger/40' : 'border-line'}`}>
      <I className={`w-5 h-5 ${warn ? 'text-danger' : 'text-ink'}`} strokeWidth={1.7} />
      <p className="mt-3 text-[14px] font-semibold text-ink leading-snug">{rule}</p>
      <p className="mt-1 text-[13px] leading-relaxed text-muted">{why}</p>
    </div>
  );
}

export function Rules({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{children}</div>;
}

/** A sub-heading inside a topic. */
export function Part({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="pt-10 mt-10 border-t border-line first:border-t-0 first:mt-0 first:pt-0">
      <h3 className="text-[18px] font-semibold tracking-tight text-ink">{title}</h3>
      {hint && <p className="mt-1 text-[14px] text-muted">{hint}</p>}
      <div className="mt-6 space-y-6">{children}</div>
    </section>
  );
}

/** Bold on-screen words inside step text. */
export function B({ children }: { children: React.ReactNode }) {
  return <span className="font-semibold">{children}</span>;
}
