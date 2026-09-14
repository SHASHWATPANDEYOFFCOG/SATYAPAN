'use client';

import { FileText, Gift, UserRound } from 'lucide-react';
import type { Assertion, Fact } from '@/types/domain';
import { cn } from '@/lib/cn';
import { istTimestamp, shortHash } from '@/lib/format';
import { OutcomeChip, TierBadge } from './badges';

/**
 * One line of the officer's dossier.
 *
 * Four states, four distinct readings. An INDETERMINATE row must never look
 * like a failure — it is a queued question about SATYAPAN's reach. A
 * NOT_APPLICABLE row carrying an exemption is a *positive* finding and reads
 * green, because it usually means an entitlement rescued a bidder who did not
 * know to claim it.
 */
export function AssertionRow({
  assertion,
  facts,
  selected,
  onSelect,
}: {
  assertion: Assertion;
  facts: Record<string, Fact>;
  selected?: boolean;
  onSelect?: (assertion: Assertion) => void;
}): JSX.Element {
  const isExemption = assertion.outcome === 'NOT_APPLICABLE' && assertion.exemption;
  const isIndeterminate = assertion.outcome === 'INDETERMINATE';
  const isFailure = assertion.outcome === 'NOT_SATISFIED';
  const head = facts[assertion.fact_ids[0]];

  const tone = isFailure
    ? 'border-danger-border bg-danger-soft'
    : isExemption
      ? 'border-success-border bg-success-soft'
      : isIndeterminate
        ? 'border-warning-border bg-warning-soft'
        : 'border-line bg-surface';

  const Wrapper = onSelect ? 'button' : 'div';

  return (
    <Wrapper
      {...(onSelect
        ? {
            type: 'button' as const,
            onClick: () => onSelect(assertion),
            'aria-pressed': selected,
          }
        : {})}
      className={cn(
        'w-full rounded-sm border px-3 py-2 text-left transition-colors duration-fast',
        tone,
        onSelect && 'hover:border-line-stronger',
        selected && 'outline outline-2 outline-offset-1 outline-accent',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 text-small font-medium text-text-primary">{assertion.claim}</p>
        <div className="flex shrink-0 items-center gap-1">
          <TierBadge tier={assertion.tier} />
        </div>
      </div>

      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        <OutcomeChip outcome={assertion.outcome} />
        {assertion.knock_out ? (
          <span className="rounded border border-line-strong px-1.5 py-0.5 text-caption uppercase tracking-wide text-text-muted">
            knock-out gate
          </span>
        ) : null}
        {head ? (
          <span className="font-mono text-caption text-text-faint">
            {head.evidence.source_id} · {shortHash(head.evidence.evidence_sha256, 6, 4)}
          </span>
        ) : null}
      </div>

      {/* The explain string is authored by a person alongside the rule. No
          model writes this sentence — which is how the brief can be fluent
          without anything being invented. */}
      <p className="mt-1 text-small text-text-secondary">{assertion.explanation}</p>

      {isExemption && assertion.exemption ? (
        <p className="mt-1 flex items-start gap-1.5 text-small text-success">
          <Gift aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Relief applied under {assertion.exemption.instrument}.
            {!assertion.exemption.claimed_by_bidder
              ? ' This relief was not claimed by the bidder.'
              : null}
          </span>
        </p>
      ) : null}

      {isIndeterminate && assertion.indeterminate_reason ? (
        <p className="mt-1 flex items-start gap-1.5 text-small text-warning">
          <UserRound aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{assertion.indeterminate_reason}</span>
        </p>
      ) : null}

      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-caption text-text-faint">
        <span className="inline-flex items-center gap-1">
          <FileText aria-hidden className="h-3 w-3" />
          {assertion.rule_id} v{assertion.rule_version}
        </span>
        <span>{istTimestamp(assertion.retrieved_at)}</span>
        {assertion.authority ? (
          <span className="text-text-muted">{assertion.authority}</span>
        ) : null}
      </div>
    </Wrapper>
  );
}
