'use client';

import type { ReactNode } from 'react';
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button } from './button';
import { RepositoryError } from '@/data';

/**
 * The four async-state primitives. Every async surface in the product has all
 * four — a screen that only renders its success state is not finished.
 */

/** Sized to the real content, so nothing shifts when the data lands. */
export function Skeleton({ className }: { className?: string }): JSX.Element {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={cn('animate-pulse-soft rounded-sm bg-surface-2', className)}
    />
  );
}

export function SkeletonRows({ rows = 4, className }: { rows?: number; className?: string }): JSX.Element {
  return (
    <div className={cn('space-y-2', className)}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-16 w-full" />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  /** Say what to do next, not merely that there is nothing here. */
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}): JSX.Element {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-line-strong bg-surface px-6 py-12 text-center">
      <div className="text-text-faint" aria-hidden>
        {icon ?? <Inbox className="h-6 w-6" />}
      </div>
      <p className="text-h3 text-text-primary">{title}</p>
      {description ? <p className="max-w-md text-small text-text-muted">{description}</p> : null}
      {action}
    </div>
  );
}

/**
 * Errors are mapped from the typed envelope: a code, a message, and what the
 * officer can do about it. A raw stack trace or an internal detail never
 * reaches this component.
 *
 * Note what this is NOT for: a government source being unavailable is a
 * *degraded* state with an action, rendered inside the source-health panel —
 * not an error page. Degrade, never block.
 */
export function ErrorState({
  error,
  onRetry,
  title = 'Something did not load',
}: {
  error: unknown;
  onRetry?: () => void;
  title?: string;
}): JSX.Element {
  const isTyped = error instanceof RepositoryError;
  const message = isTyped
    ? error.message
    : 'The request could not be completed. No further detail is available here.';
  const recovery = isTyped ? error.recovery : undefined;
  const code = isTyped ? error.code : 'UNKNOWN';

  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-lg border border-danger-border bg-danger-soft px-6 py-6"
    >
      <div className="flex items-center gap-2 text-danger">
        <AlertTriangle aria-hidden className="h-5 w-5" />
        <p className="text-h3">{title}</p>
      </div>
      <p className="text-small text-text-secondary">{message}</p>
      {recovery ? <p className="text-small text-text-muted">{recovery}</p> : null}
      <div className="flex items-center gap-3">
        {onRetry ? (
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RefreshCw aria-hidden className="h-3.5 w-3.5" />
            Retry
          </Button>
        ) : null}
        <code className="font-mono text-caption uppercase tracking-wider text-text-faint">{code}</code>
      </div>
    </div>
  );
}
