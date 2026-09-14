'use client';

import { ShieldOff, ShieldCheck } from 'lucide-react';
import type { CrossDocCheck, ForensicReport } from '@/types/domain';
import { cn } from '@/lib/cn';
import { probability, signed } from '@/lib/format';

/**
 * The right column: why the system is uneasy.
 *
 * The bar chart is deliberately small and honest — it shows what each detector
 * actually contributed to the fusion, including the ones that contributed
 * nothing. A panel that only showed the detectors that fired would overstate
 * the case, and this finding is never allowed to become a verdict.
 */
export function ForensicPanel({
  report,
  className,
}: {
  report: ForensicReport;
  className?: string;
}): JSX.Element {
  const max = Math.max(...report.detectors.map((d) => d.contribution), 0.01);

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-small font-medium text-text-primary">Fusion probability</span>
        <span
          className={cn(
            'tabular font-mono text-h3 font-semibold',
            report.tamper_probability >= 0.5 ? 'text-danger' : 'text-success',
          )}
        >
          {probability(report.tamper_probability)}
        </span>
      </div>

      <ul className="space-y-1.5" aria-label="Per-detector contribution">
        {report.detectors.map((detector) => {
          const fired = detector.contribution > 0;
          return (
            <li key={detector.id} className="space-y-0.5">
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className={cn('text-caption', fired ? 'text-text-secondary' : 'text-text-faint')}
                >
                  {detector.label}
                </span>
                <span
                  className={cn(
                    'tabular font-mono text-caption',
                    fired ? 'text-text-primary' : 'text-text-faint',
                  )}
                >
                  {fired ? signed(detector.contribution) : '0.00'}
                </span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-surface-2">
                <div
                  className="h-full rounded-full bg-saffron transition-[width] duration-emphasis ease-enter"
                  style={{ width: `${(detector.contribution / max) * 100}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>

      {/* Detector 7 is the one that changes the economics: a valid issuer
          signature is deterministic and conclusive, with no model involved. */}
      <div
        className={cn(
          'flex items-start gap-2 rounded-sm border px-2 py-1.5 text-caption',
          report.signature_present
            ? 'border-success-border bg-success-soft text-success'
            : 'border-warning-border bg-warning-soft text-warning',
        )}
      >
        {report.signature_present ? (
          <ShieldCheck aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        ) : (
          <ShieldOff aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        )}
        <span>
          Signature present: <strong>{report.signature_present ? 'yes' : 'no'}</strong>
          {report.signature_present
            ? ' — issuer signature validates, which settles authenticity without a model.'
            : ' — this document type is normally issued signed.'}
        </span>
      </div>
    </div>
  );
}

/**
 * The single most persuasive item on the screen.
 *
 * A forger who edits one certificate rarely edits all eight consistently, so
 * the same field read from two independent documents is the cheapest and
 * strongest integrity signal SATYAPAN has.
 */
export function CrossDocumentCheck({
  check,
  className,
}: {
  check: CrossDocCheck;
  className?: string;
}): JSX.Element {
  return (
    <div
      className={cn(
        'space-y-2 rounded-sm border border-danger-border bg-danger-soft px-3 py-2',
        className,
      )}
    >
      <p className="text-caption uppercase tracking-wider text-danger">Cross-document check</p>
      <p className="text-small text-text-secondary">{check.field}</p>

      <dl className="space-y-1">
        {check.observations.map((observation) => (
          <div key={observation.doc_id} className="flex items-baseline justify-between gap-2">
            <dt className="min-w-0 truncate text-caption text-text-muted">
              {observation.doc_label} · p.{observation.page}
            </dt>
            <dd className="tabular shrink-0 font-mono text-small font-semibold text-text-primary">
              {observation.value_display}
            </dd>
          </div>
        ))}
      </dl>

      <p className="text-small font-medium text-danger">{check.note}</p>
    </div>
  );
}
