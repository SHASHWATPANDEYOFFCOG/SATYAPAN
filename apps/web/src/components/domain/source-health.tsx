'use client';

import { AlertCircle, CheckCircle2, CircleDashed, UserRound, XCircle } from 'lucide-react';
import type { SourceHealth, SourceStatus, VerificationRun } from '@/types/domain';
import { cn } from '@/lib/cn';
import { elapsed } from '@/lib/format';
import { TierBadge } from './badges';

/**
 * Source health, with degraded sources given the same visual weight as healthy
 * ones. Hiding a gap is how a decision-support tool becomes a liability: an
 * officer who cannot see that EPFO answered from a lower rung cannot judge how
 * much the coverage figure is worth.
 */

const STATUS_META: Record<
  SourceStatus,
  { label: string; className: string; Icon: typeof CheckCircle2 }
> = {
  OK: { label: 'OK', className: 'text-success', Icon: CheckCircle2 },
  DEGRADED: { label: 'Degraded', className: 'text-warning', Icon: AlertCircle },
  UNREACHABLE: { label: 'Unreachable', className: 'text-danger', Icon: XCircle },
  PENDING: { label: 'Pending', className: 'text-text-faint', Icon: CircleDashed },
  HUMAN_TASK: { label: 'Human task', className: 'text-info', Icon: UserRound },
};

export function SourceHealthPanel({
  sources,
  className,
}: {
  sources: SourceHealth[];
  className?: string;
}): JSX.Element {
  // Anything that is not clean sorts to the top. The officer should not have to
  // scan a list of sixteen green rows to find the one that did not answer.
  const ordered = [...sources].sort((a, b) => {
    const rank = (s: SourceHealth): number =>
      s.status === 'UNREACHABLE' ? 0 : s.status === 'DEGRADED' ? 1 : s.status === 'PENDING' ? 2 : 3;
    return rank(a) - rank(b);
  });

  const healthy = ordered.filter((s) => s.status === 'OK');
  const notable = ordered.filter((s) => s.status !== 'OK');

  return (
    <div className={cn('space-y-3', className)}>
      {notable.map((source) => (
        <SourceRow key={source.source_id} source={source} prominent />
      ))}

      {healthy.length > 0 ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-sm border border-line bg-surface-2 px-3 py-2">
          <CheckCircle2 aria-hidden className="h-3.5 w-3.5 shrink-0 text-success" />
          <span className="text-caption uppercase tracking-wider text-text-faint">
            {healthy.length} sources OK
          </span>
          <span className="text-small text-text-muted">
            {healthy.map((s) => s.label).join(' · ')}
          </span>
        </div>
      ) : null}
    </div>
  );
}

export function SourceRow({
  source,
  prominent = false,
}: {
  source: SourceHealth;
  prominent?: boolean;
}): JSX.Element {
  const meta = STATUS_META[source.status];
  return (
    <div
      className={cn(
        'flex flex-col gap-1 rounded-sm border px-3 py-2',
        prominent ? 'border-line-strong bg-surface' : 'border-line bg-surface-2',
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <meta.Icon aria-hidden className={cn('h-3.5 w-3.5 shrink-0', meta.className)} />
        <span className="text-small font-medium text-text-primary">{source.label}</span>
        <span className={cn('text-caption uppercase tracking-wider', meta.className)}>
          {meta.label}
        </span>
        <span className="font-mono text-caption text-text-faint">rung {source.rung}</span>
        <TierBadge tier={source.tier} />
        {source.breaker !== 'CLOSED' ? (
          <span className="font-mono text-caption text-text-faint">
            breaker {source.breaker.toLowerCase().replace('_', '-')}
          </span>
        ) : null}
        {source.queued_human_tasks > 0 ? (
          <span className="inline-flex items-center gap-1 rounded border border-info-border bg-info-soft px-1.5 py-0.5 text-caption text-info">
            <UserRound aria-hidden className="h-3 w-3" />
            {source.queued_human_tasks} human task
            {source.queued_human_tasks === 1 ? '' : 's'} queued
          </span>
        ) : null}
      </div>

      {/* The degraded reason is a user-facing string, not a log line. */}
      {source.degraded_reason ? (
        <p className="text-small text-text-muted">{source.degraded_reason}</p>
      ) : null}
    </div>
  );
}

/**
 * The run-status strip. Reads as one sentence an officer can absorb without
 * stopping: what answered, what degraded, what it cost in coverage.
 */
export function RunStatusStrip({
  run,
  className,
}: {
  run: VerificationRun;
  className?: string;
}): JSX.Element {
  const ok = run.sources.filter((s) => s.status === 'OK').length;
  const degraded = run.sources.filter((s) => s.status === 'DEGRADED');
  const unreachable = run.sources.filter((s) => s.status === 'UNREACHABLE');
  const pending = run.sources.filter((s) => s.status === 'PENDING').length;
  const running = run.status === 'RUNNING' || run.status === 'QUEUED';

  return (
    <div
      className={cn('flex flex-wrap items-center gap-x-3 gap-y-1 text-small', className)}
      aria-live="polite"
    >
      <span className="inline-flex items-center gap-1 text-text-secondary">
        <CheckCircle2 aria-hidden className="h-3.5 w-3.5 text-success" />
        <span className="tabular">{ok}</span> sources OK
      </span>

      {degraded.map((s) => (
        <span key={s.source_id} className="inline-flex items-center gap-1 text-warning">
          <AlertCircle aria-hidden className="h-3.5 w-3.5" />
          {s.label} degraded → {s.tier}
        </span>
      ))}

      {unreachable.map((s) => (
        <span key={s.source_id} className="inline-flex items-center gap-1 text-danger">
          <XCircle aria-hidden className="h-3.5 w-3.5" />
          {s.label} unreachable
        </span>
      ))}

      {pending > 0 ? (
        <span className="inline-flex items-center gap-1 text-text-muted">
          <CircleDashed aria-hidden className="h-3.5 w-3.5 animate-spin" />
          <span className="tabular">{pending}</span> pending
        </span>
      ) : null}

      <span className="text-text-secondary">
        Coverage <span className="tabular font-semibold">{run.coverage}%</span>
      </span>

      <span className="text-text-muted">
        {running ? 'Verifying…' : `Completed in ${elapsed(run.elapsed_ms)}`}
      </span>
    </div>
  );
}
