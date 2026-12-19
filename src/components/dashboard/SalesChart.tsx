'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { day, money, moneyCompact, num } from '@/lib/format';
import type { DashboardStats } from '@/lib/types';

type Point = DashboardStats['dailySales'][number];

const HEIGHT = 220;
const VIEWS = ['chart', 'table'] as const;

const weekdayFmt = new Intl.DateTimeFormat('en-IN', { weekday: 'short' });
function weekday(isoDate: string) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return weekdayFmt.format(new Date(y, m - 1, d));
}
const PAD = { top: 12, right: 8, bottom: 26, left: 52 };

/** Round the axis max up to a clean 1/2/5 × 10ⁿ step so ticks read well. */
function niceMax(value: number): { max: number; step: number } {
  if (value <= 0) return { max: 100_00, step: 25_00 };
  const rough = value / 4;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= rough) ?? 10 * pow;
  return { max: step * Math.ceil(value / step), step };
}

/**
 * Paid revenue per day. One series, so one hue (the brand brown) and no
 * legend; hover or focus a day for the exact revenue and order count.
 */
export function SalesChart({ data }: { data: Point[] }) {
  const [width, setWidth] = useState(720);
  const [active, setActive] = useState<number | null>(null);
  const [view, setView] = useState<(typeof VIEWS)[number]>('chart');
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(280, Math.floor(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { max, ticks } = useMemo(() => {
    const top = Math.max(...data.map((d) => d.revenue), 0);
    const { max, step } = niceMax(top);
    const ticks: number[] = [];
    for (let v = 0; v <= max + 1; v += step) ticks.push(v);
    return { max, ticks };
  }, [data]);

  const plotW = width - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const slot = plotW / Math.max(1, data.length);
  const gap = 2; // surface gap between adjacent bars
  const barW = Math.max(2, Math.min(36, slot - gap * 2 - slot * 0.25));
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH;
  const labelEvery = Math.ceil(data.length / Math.max(1, Math.floor(plotW / 56)));
  const total = data.reduce((s, d) => s + d.revenue, 0);
  const orders = data.reduce((s, d) => s + d.orders, 0);
  const hovered = active !== null ? data[active] : null;

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-baseline gap-3 min-w-0">
          <span className="text-xl font-semibold tracking-tight text-ink tnum">{money(total, { whole: true })}</span>
          <span className="text-xs text-subtle truncate">
            {num(orders)} paid {orders === 1 ? 'order' : 'orders'} in {data.length} days
          </span>
        </div>
        <div role="group" aria-label="View" className="flex p-0.5 rounded-md bg-line-soft shrink-0">
          {VIEWS.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={`px-2.5 h-6 rounded text-[12px] capitalize transition-colors cursor-pointer ${
                view === v ? 'bg-white text-ink font-medium shadow-sm' : 'text-subtle hover:text-ink'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* The table takes the chart's exact height, so switching views never moves the cards around it. */}
      {view === 'table' && <SalesTable data={data} total={total} orders={orders} />}

      <div ref={boxRef} className={`relative w-full ${view === 'table' ? 'hidden' : ''}`} onMouseLeave={() => setActive(null)}>
        <svg width={width} height={HEIGHT} role="img" aria-label={`Daily revenue for the last ${data.length} days`} className="block">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="#F0F0F0" strokeWidth={1} />
              <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="#737373" className="tnum">
                {t === 0 ? '₹0' : moneyCompact(t)}
              </text>
            </g>
          ))}

          {data.map((d, i) => {
            const cx = PAD.left + slot * i + slot / 2;
            const h = Math.max(0, y(0) - y(d.revenue));
            const x = cx - barW / 2;
            const r = Math.min(4, barW / 2, h);
            const isActive = active === i;
            return (
              <g key={d.date}>
                {h > 0 && (
                  <path
                    d={`M${x},${y(0)} v${-(h - r)} q0,${-r} ${r},${-r} h${barW - 2 * r} q${r},0 ${r},${r} v${h - r} z`}
                    fill={active === null || isActive ? '#5A340F' : '#D9CFC4'}
                  />
                )}
                {i % labelEvery === 0 && (
                  <text x={cx} y={HEIGHT - 8} textAnchor="middle" fontSize={11} fill="#737373">
                    {day(d.date)}
                  </text>
                )}
                {/* Hit target: the whole column, wider than the bar. */}
                <rect
                  x={PAD.left + slot * i}
                  y={PAD.top}
                  width={slot}
                  height={plotH}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${day(d.date)}: ${money(d.revenue)} from ${d.orders} orders`}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="outline-none cursor-default"
                />
              </g>
            );
          })}
          <line x1={PAD.left} x2={width - PAD.right} y1={y(0)} y2={y(0)} stroke="#D6D6D6" strokeWidth={1} />
        </svg>

        {hovered && active !== null && (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-lg bg-ink text-white px-3 py-2 text-xs shadow-lg whitespace-nowrap"
            style={{
              left: Math.min(Math.max(PAD.left + slot * active + slot / 2, 70), width - 70),
              top: Math.max(0, y(hovered.revenue) - 58),
            }}
          >
            <div className="font-semibold">{day(hovered.date)}</div>
            <div className="tnum">
              {money(hovered.revenue)} · {hovered.orders} {hovered.orders === 1 ? 'order' : 'orders'}
            </div>
          </div>
        )}
      </div>

    </div>
  );
}

function SalesTable({ data, total, orders }: { data: Point[]; total: number; orders: number }) {
  const top = Math.max(...data.map((d) => d.revenue), 0);
  const rows = [...data].reverse(); // newest first, like every other list in the dashboard

  return (
    <div className="h-[220px] overflow-y-auto rounded-md border border-line">
      <table className="w-full text-[13px] tnum">
        <thead className="sticky top-0 z-10 bg-canvas">
          <tr className="text-left text-subtle">
            <th className="px-4 h-9 font-medium">Day</th>
            <th className="px-4 h-9 font-medium text-right w-20">Orders</th>
            <th className="px-4 h-9 font-medium text-right w-32">Revenue</th>
            <th className="px-4 h-9 font-medium w-[30%] hidden sm:table-cell">
              <span className="sr-only">Share of the busiest day</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((d) => {
            const empty = d.orders === 0;
            return (
              <tr key={d.date} className={empty ? 'text-subtle' : 'text-ink'}>
                <td className="px-4 h-9 whitespace-nowrap">
                  {day(d.date)} <span className="text-subtle">· {weekday(d.date)}</span>
                </td>
                <td className="px-4 h-9 text-right">{empty ? '–' : num(d.orders)}</td>
                <td className={`px-4 h-9 text-right ${empty ? '' : 'font-medium'}`}>{empty ? '–' : money(d.revenue, { whole: true })}</td>
                <td className="px-4 h-9 hidden sm:table-cell">
                  {!empty && top > 0 && (
                    <span className="block h-1.5 rounded-full bg-line-soft overflow-hidden">
                      <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.max(4, (d.revenue / top) * 100)}%` }} />
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot className="sticky bottom-0 bg-white">
          <tr className="text-ink font-semibold border-t border-line-strong">
            <td className="px-4 h-9">Total</td>
            <td className="px-4 h-9 text-right">{num(orders)}</td>
            <td className="px-4 h-9 text-right">{money(total, { whole: true })}</td>
            <td className="hidden sm:table-cell" />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
