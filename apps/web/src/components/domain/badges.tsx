'use client';

import {
  AlertOctagon,
  Check,
  CircleSlash,
  HelpCircle,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import type { FlagKind, RiskLevel, RuleOutcome, TrustTier } from '@/types/domain';
import { TIER_MEANING, canAssertFailure } from '@/types/domain';
import { cn } from '@/lib/cn';
import { Tooltip } from '@/components/ui/tooltip';

/**
 * Domain encoding lives here and nowhere else.
 *
 * Every badge in this file pairs its colour with a text label and, where it
 * carries a state, an icon. That is not a stylistic preference: these screens
 * get photocopied into procurement files and read by colour-blind officers,
 * and a status that exists only as a hue does not survive either.
 */

const TIER_CLASS: Record<TrustTier, string> = {
  T0: 'text-tier-0 border-tier-0/35 bg-[var(--tier-0-soft)]',
  T1: 'text-tier-1 border-tier-1/35 bg-[var(--tier-1-soft)]',
  T2: 'text-tier-2 border-tier-2/35 bg-[var(--tier-2-soft)]',
  T3: 'text-tier-3 border-tier-3/35 bg-[var(--tier-3-soft)]',
  T4: 'text-tier-4 border-tier-4/35 bg-[var(--tier-4-soft)]',
};

/**
 * The tier always shows its own label. A colour alone would not tell an
 * officer whether the value in front of them can support a disqualification.
 */
export function TierBadge({ tier, className }: { tier: TrustTier; className?: string }): JSX.Element {
  const authority = canAssertFailure(tier)
    ? 'This tier can assert a hard failure.'
    : 'This tier raises an exception for you; it cannot fail a bidder on its own.';

  return (
    <Tooltip content={`${TIER_MEANING[tier]}. ${authority}`}>
      <span
        className={cn(
          'inline-flex shrink-0 items-center rounded border px-1.5 py-0.5 font-mono text-caption font-semibold',
          TIER_CLASS[tier],
          className,
        )}
      >
        {tier}
      </span>
    </Tooltip>
  );
}

const OUTCOME_META: Record<
  RuleOutcome,
  { label: string; className: string; Icon: typeof Check }
> = {
  SATISFIED: {
    label: 'Satisfied',
    className: 'text-success border-success-border bg-success-soft',
    Icon: Check,
  },
  NOT_SATISFIED: {
    label: 'Not satisfied',
    className: 'text-danger border-danger-border bg-danger-soft',
    Icon: X,
  },
  // Never styled as a failure. "We could not establish this" is a statement
  // about SATYAPAN's reach, not about the bidder.
  INDETERMINATE: {
    label: 'Indeterminate',
    className: 'text-warning border-warning-border bg-warning-soft',
    Icon: HelpCircle,
  },
  // Usually a positive: an entitlement removed the requirement.
  NOT_APPLICABLE: {
    label: 'Not applicable',
    className: 'text-info border-info-border bg-info-soft',
    Icon: CircleSlash,
  },
};

export function OutcomeChip({
  outcome,
  className,
}: {
  outcome: RuleOutcome;
  className?: string;
}): JSX.Element {
  const { label, className: tone, Icon } = OUTCOME_META[outcome];
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 text-caption font-medium uppercase tracking-wide',
        tone,
        className,
      )}
    >
      <Icon aria-hidden className="h-3 w-3" />
      {label}
    </span>
  );
}

const RISK_META: Record<RiskLevel, { className: string; Icon: typeof ShieldCheck }> = {
  LOW: { className: 'text-success border-success-border bg-success-soft', Icon: ShieldCheck },
  MODERATE: { className: 'text-warning border-warning-border bg-warning-soft', Icon: ShieldAlert },
  HIGH: { className: 'text-saffron border-saffron-border bg-saffron-soft', Icon: ShieldAlert },
  CRITICAL: { className: 'text-danger border-danger-border bg-danger-soft', Icon: AlertOctagon },
};

/** Risk is its own axis. It is never blended into the compliance score. */
export function RiskBadge({ level, className }: { level: RiskLevel; className?: string }): JSX.Element {
  const { className: tone, Icon } = RISK_META[level];
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 text-caption font-semibold uppercase tracking-wide',
        tone,
        className,
      )}
    >
      <Icon aria-hidden className="h-3 w-3" />
      {level}
    </span>
  );
}

const FLAG_META: Record<FlagKind, { className: string; Icon: typeof Check }> = {
  KNOCK_OUT: { className: 'text-danger border-danger-border bg-danger-soft', Icon: AlertOctagon },
  CLUSTER: { className: 'text-danger border-danger-border bg-danger-soft', Icon: Users },
  TAMPER_SUSPECTED: { className: 'text-saffron border-saffron-border bg-saffron-soft', Icon: ShieldAlert },
  // A positive finding, and it reads as one.
  EXEMPTION_APPLIED: { className: 'text-success border-success-border bg-success-soft', Icon: ShieldCheck },
  INDETERMINATE: { className: 'text-warning border-warning-border bg-warning-soft', Icon: HelpCircle },
  DEGRADED_SOURCE: { className: 'text-warning border-warning-border bg-warning-soft', Icon: HelpCircle },
};

export function FlagChip({
  kind,
  label,
  detail,
  className,
}: {
  kind: FlagKind;
  label: string;
  detail?: string;
  className?: string;
}): JSX.Element {
  const { className: tone, Icon } = FLAG_META[kind];
  const chip = (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 text-caption font-semibold uppercase tracking-wide',
        tone,
        className,
      )}
    >
      <Icon aria-hidden className="h-3 w-3" />
      {label}
    </span>
  );
  return detail ? <Tooltip content={detail}>{chip}</Tooltip> : chip;
}
