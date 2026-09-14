import Link from 'next/link';
import { Compass, Search } from 'lucide-react';
import { AmbientField } from '@/components/visuals/ambient-field';

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen items-center justify-center px-4">
      <AmbientField variant="hero" />
      <div className="max-w-md text-center">
        <p className="font-mono text-caption uppercase tracking-[0.18em] text-accent">Error 404</p>
        <h1 className="mt-2 text-h1 text-text-primary">That page does not exist</h1>
        <p className="mt-2 text-body text-text-muted">
          The link may be stale, or the tender may have been sealed. Your tender list is the fastest
          way back — or press{' '}
          <kbd className="rounded border border-line px-1 font-mono text-caption">⌘K</kbd> from
          anywhere in the console to search.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/tenders"
            className="inline-flex items-center gap-2 rounded-sm bg-accent px-4 py-2 text-small font-medium text-accent-fg transition-colors duration-fast hover:bg-accent-hover"
          >
            <Compass aria-hidden className="h-4 w-4" />
            Go to tenders
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-sm border border-line-strong px-4 py-2 text-small text-text-secondary transition-colors duration-fast hover:bg-surface-2"
          >
            <Search aria-hidden className="h-4 w-4" />
            Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
