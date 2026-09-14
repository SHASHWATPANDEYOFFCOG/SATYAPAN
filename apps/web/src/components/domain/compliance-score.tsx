'use client';

import { ArrowUpRight } from 'lucide-react';
import type { ComplianceScore } from '@/types/domain';
import { cn } from '@/lib/cn';
import { useEvidence, type EvidenceTarget } from '@/components/evidence/evidence-context';
import { Tooltip } from '@/components/ui/tooltip';
import { useT } from '@/i18n';

/**
 * Compliance and coverage render together, always.
 *
 * There is no prop to hide coverage and no variant that shows the score alone,
 * because the two numbers answer different questions: "how much of what binds
 * this bidder is met" and "how much of it we were actually able to check".
 * A bidder at 91 with 98% coverage and one at 91 with 62% coverage are in
 * completely different situations, and an officer who cannot see which is
 * being asked to decide blind.
 */
export function ComplianceScoreDisplay({
  compliance,
  evidence,
  size = 'md',
  className,
}: {
  compliance: ComplianceScore;
  /** Where clicking the score should open. Omit only for aggregate figures. */
  evidence?: EvidenceTarget;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}): JSX.Element {
  const { open } = useEvidence();
  const t = useT();

  const scoreSize =
    size === 'lg' ? 'text-h1' : size === 'md' ? 'text-h2' : 'text-h3';

  // A band only exists where uncertain (T3-derived) evidence contributed.
  const hasBand =
    compliance.interval[0] !== compliance.score || compliance.interval[1] !== compliance.score;

  const body = (
    <div className={cn('flex flex-col items-end gap-0.5', className)}>
      <div className="flex items-baseline gap-1.5">
        <span className="text-caption uppercase tracking-wider text-text-faint">
          {t('score.compliance')}
        </span>
        <span className={cn('tabular font-semibold text-text-primary', scoreSize)}>
          {compliance.score.toFixed(1)}
        </span>
        {evidence ? (
          <ArrowUpRight aria-hidden className="h-3.5 w-3.5 text-text-faint" />
        ) : null}
      </div>

      <div className="flex items-center gap-2 text-caption text-text-muted">
        <span className="tabular">
          {t('score.coverage')} {compliance.coverage.toFixed(1)}%
        </span>
        {hasBand ? (
          <span className="tabular font-mono text-text-faint">
            {compliance.interval[0].toFixed(1)}–{compliance.interval[1].toFixed(1)}
          </span>
        ) : null}
      </div>
    </div>
  );

  if (!evidence) {
    return (
      <Tooltip content={t('score.coverageHelp')}>
        <div>{body}</div>
      </Tooltip>
    );
  }

  return (
    <button
      type="button"
      onClick={() => open(evidence)}
      aria-label={`${t('evidence.openDrawer')} — ${t('score.compliance')} ${compliance.score.toFixed(1)}, ${t('score.coverage')} ${compliance.coverage.toFixed(1)}%`}
      className="rounded-sm px-1 text-left transition-colors duration-fast hover:bg-surface-2"
    >
      {body}
    </button>
  );
}

/**
 * The coverage bar. Rendered with the same visual weight as the score, because
 * saying what we could not check is not a footnote.
 */
export function CoverageBar({
  coverage,
  className,
}: {
  coverage: number;
  className?: string;
}): JSX.Element {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2"
        role="meter"
        aria-valuenow={Math.round(coverage)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Coverage"
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-normal ease-move"
          style={{ width: `${coverage}%` }}
        />
      </div>
      <span className="tabular font-mono text-caption text-text-muted">{coverage.toFixed(0)}%</span>
    </div>
  );
}
