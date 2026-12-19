import type { Paise } from './types';

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
const inrWhole = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });
const count = new Intl.NumberFormat('en-IN');

/** 5840764 paise → "₹58,407.64". `whole` drops the paise for headline numbers. */
export function money(paise: Paise | null | undefined, { whole = false } = {}): string {
  if (paise == null) return '—';
  const rupees = paise / 100;
  return whole ? inrWhole.format(Math.round(rupees)) : inr.format(rupees);
}

/** 5840764 paise → "₹58.4K", for chart axes. */
export function moneyCompact(paise: Paise): string {
  return `₹${compact.format(paise / 100)}`;
}

export function num(n: number | null | undefined): string {
  return n == null ? '—' : count.format(n);
}

/** Rupees typed in a form → integer paise. Returns null for empty or invalid input. */
export function rupeesToPaise(value: string): Paise | null {
  const trimmed = value.trim();
  if (trimmed === '') return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

/** Paise → the plain rupee string a form input shows ("249.5"). */
export function paiseToRupees(paise: Paise | null | undefined): string {
  if (paise == null) return '';
  return String(paise / 100);
}

const dateFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
});
const dayFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });

export function date(iso: string | null | undefined): string {
  return iso ? dateFmt.format(new Date(iso)) : '—';
}

export function dateTime(iso: string | null | undefined): string {
  return iso ? dateTimeFmt.format(new Date(iso)) : '—';
}

/** "2026-12-15" (a calendar day from the API) → "15 Dec", without timezone drift. */
export function day(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  return dayFmt.format(new Date(y, m - 1, d));
}

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return '—';
  const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return rtf.format(seconds, 'second');
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), 'hour');
  if (abs < 86400 * 30) return rtf.format(Math.round(seconds / 86400), 'day');
  return date(iso);
}

/** ISO string → value for <input type="datetime-local"> in the browser's timezone. */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** <input type="datetime-local"> value → ISO string with offset, as the API expects. */
export function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function titleCase(snake: string): string {
  return snake.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
