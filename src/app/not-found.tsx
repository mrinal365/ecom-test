import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center p-6 bg-white">
      <span className="text-sm text-subtle mb-1">404</span>
      <h1 className="text-xl font-semibold tracking-tight text-ink">This page is not in the dashboard</h1>
      <p className="text-sm text-muted mt-2">The link may be old, or the item was removed.</p>
      <Link href="/" className="mt-5 inline-flex items-center h-9 px-3.5 rounded-md bg-brand text-white text-sm font-medium hover:bg-brand-dark">
        Back to overview
      </Link>
    </div>
  );
}
