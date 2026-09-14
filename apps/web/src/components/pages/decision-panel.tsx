'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Info, ShieldCheck } from 'lucide-react';
import type { BidderSummary, DecisionAction, Recommendation } from '@/types/domain';
import { canAssertFailure } from '@/types/domain';
import { repository } from '@/data';
import { cn } from '@/lib/cn';
import { istTimestamp } from '@/lib/format';
import { useT } from '@/i18n';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/cards';
import { ErrorState } from '@/components/ui/states';
import { useToast } from '@/components/ui/toast';
import { ReasonCodeSelect } from '@/components/domain/reason-code-select';
import { useEvidence } from '@/components/evidence/evidence-context';

/**
 * The decision panel.
 *
 * Three things this component must never do: say "Disqualified"; offer an
 * action without a reason code; or state a recommendation without explaining
 * why the evidence supports it. The asymmetry — that a tier-T3 finding cannot
 * assert a failure — is printed in the interface itself, because an officer
 * who does not understand why a suspicious document is only a question will
 * either over-trust the system or ignore it.
 */

const RECOMMENDATION_COPY: Record<Recommendation, { label: string; tone: string }> = {
  PROCEED: { label: 'Proceed', tone: 'text-success' },
  REVIEW_REQUIRED: { label: 'Review required', tone: 'text-saffron' },
  SEEK_CLARIFICATION: { label: 'Seek clarification', tone: 'text-warning' },
  NON_RESPONSIVE: { label: 'Non-responsive', tone: 'text-danger' },
  ESCALATE: { label: 'Escalate', tone: 'text-danger' },
};

const ACTIONS: Array<{ action: DecisionAction; labelKey: Parameters<ReturnType<typeof useT>>[0] }> = [
  { action: 'QUALIFY', labelKey: 'decision.qualify' },
  { action: 'SEEK_CLARIFICATION', labelKey: 'decision.seekClarification' },
  { action: 'MARK_NON_RESPONSIVE', labelKey: 'decision.markNonResponsive' },
  { action: 'ESCALATE', labelKey: 'decision.escalate' },
];

export function DecisionPanel({
  tenderId,
  bidder,
}: {
  tenderId: string;
  bidder: BidderSummary;
}) {
  const t = useT();
  const queryClient = useQueryClient();
  const { open } = useEvidence();
  const { toast } = useToast();

  const [action, setAction] = useState<DecisionAction | null>(null);
  const [reasonCode, setReasonCode] = useState<string | null>(null);
  const [justification, setJustification] = useState('');
  const [touched, setTouched] = useState(false);

  const reasonCodes = useQuery({
    queryKey: ['reason-codes'],
    queryFn: () => repository.getReasonCodes(),
  });

  const dossier = useQuery({
    queryKey: ['dossier', tenderId, bidder.bidder_id],
    queryFn: () => repository.getDossier(tenderId, bidder.bidder_id),
  });

  const record = useMutation({
    mutationFn: () =>
      repository.postDecision({
        tender_id: tenderId,
        bidder_id: bidder.bidder_id,
        action: action!,
        reason_code: reasonCode!,
        justification,
        evidence_hashes: (dossier.data?.assertions ?? []).flatMap((a) => a.evidence_hashes),
      }),
    onSuccess: (decision) => {
      void queryClient.invalidateQueries({ queryKey: ['bidders', tenderId] });
      void queryClient.invalidateQueries({ queryKey: ['dossier', tenderId, bidder.bidder_id] });
      toast({
        tone: 'success',
        title: t('decision.recorded'),
        detail: `${bidder.legal_name} · ${decision.reason_code} · ledger entry #${decision.ledger_seq}`,
      });
      setAction(null);
      setReasonCode(null);
      setJustification('');
      setTouched(false);
    },
  });

  const recommendation = RECOMMENDATION_COPY[bidder.recommendation];

  const topException = [...(dossier.data?.exceptions ?? [])].sort((a, b) => a.rank - b.rank)[0];
  const governingAssertion = topException
    ? dossier.data?.assertions.find((a) => a.assertion_id === topException.assertion_id)
    : undefined;
  const showsAsymmetry = Boolean(governingAssertion && !canAssertFailure(governingAssertion.tier));

  const decided = bidder.decision;
  const justificationTooShort = justification.trim().length < 4;

  return (
    <Card>
      <CardHeader
        title={t('decision.title')}
        subtitle={bidder.legal_name}
        action={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => open({ tenderId, bidderId: bidder.bidder_id })}
          >
            {t('evidence.title')}
          </Button>
        }
      />
      <CardBody className="space-y-4">
        <div className="space-y-1">
          <p className="text-small text-text-secondary">
            <span className="text-text-faint">{t('decision.recommends')}: </span>
            <span className={cn('font-semibold uppercase tracking-wide', recommendation.tone)}>
              {recommendation.label}
            </span>
            {topException ? (
              <span className="text-text-muted"> — {topException.title.toLowerCase()}.</span>
            ) : null}
          </p>
          {dossier.data?.brief[0] ? (
            <p className="text-small text-text-muted">{dossier.data.brief[0]}</p>
          ) : null}
        </div>

        {dossier.data && dossier.data.exceptions.length > 0 ? (
          <ol className="space-y-1.5">
            {[...dossier.data.exceptions]
              .sort((a, b) => a.rank - b.rank)
              .map((exception) => (
                <li key={exception.exception_id}>
                  <button
                    type="button"
                    onClick={() =>
                      open({
                        tenderId,
                        bidderId: bidder.bidder_id,
                        assertionId: exception.assertion_id,
                      })
                    }
                    className="w-full rounded-sm border border-line bg-surface-2 px-3 py-2 text-left transition-colors duration-fast hover:border-line-strong"
                  >
                    <div className="flex items-center gap-2">
                      <span className="tabular font-mono text-caption text-text-faint">
                        {exception.rank}
                      </span>
                      <span className="text-small font-medium text-text-primary">
                        {exception.title}
                      </span>
                    </div>
                    <p className="mt-0.5 text-small text-text-muted">{exception.detail}</p>
                  </button>
                </li>
              ))}
          </ol>
        ) : null}

        {showsAsymmetry && governingAssertion ? (
          <p className="flex items-start gap-2 rounded-sm border border-info-border bg-info-soft px-3 py-2 text-small text-info">
            <Info aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              This finding was established at tier {governingAssertion.tier}. Only tier T0–T1
              evidence can assert that a bidder has failed a requirement, so this is raised for your
              decision rather than resolved against the bidder.
            </span>
          </p>
        ) : null}

        {decided ? (
          <div className="flex items-start gap-2 rounded-sm border border-success-border bg-success-soft px-3 py-2 text-small text-success">
            <ShieldCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Recorded: <strong>{decided.action.replace(/_/g, ' ').toLowerCase()}</strong> under{' '}
              <span className="font-mono">{decided.reason_code}</span> by {decided.officer} at{' '}
              {istTimestamp(decided.decided_at)}. Ledger entry #{decided.ledger_seq}.
            </span>
          </div>
        ) : null}

        <div className="space-y-3 border-t border-line pt-3">
          <p className="text-small text-text-muted">{t('decision.yours')}</p>

          <div className="flex flex-wrap gap-2">
            {ACTIONS.map((item) => (
              <Button
                key={item.action}
                variant={
                  action === item.action
                    ? item.action === 'MARK_NON_RESPONSIVE' || item.action === 'ESCALATE'
                      ? 'destructive'
                      : 'primary'
                    : 'outline'
                }
                size="sm"
                onClick={() => {
                  setAction(item.action);
                  setReasonCode(null);
                  setTouched(false);
                }}
                aria-pressed={action === item.action}
              >
                {t(item.labelKey)}
              </Button>
            ))}
          </div>

          <p className="text-caption text-text-faint">{t('decision.reasonRequired')}</p>

          {action ? (
            <div className="space-y-3 rounded-sm border border-line-strong bg-surface-2 p-3">
              <div className="space-y-1">
                <label htmlFor="reason-code" className="text-small font-medium text-text-secondary">
                  {t('decision.reasonCode')}
                </label>
                {reasonCodes.data ? (
                  <ReasonCodeSelect
                    id="reason-code"
                    codes={reasonCodes.data}
                    action={action}
                    value={reasonCode}
                    onChange={setReasonCode}
                  />
                ) : null}
              </div>

              <div className="space-y-1">
                <label htmlFor="justification" className="text-small font-medium text-text-secondary">
                  {t('decision.justification')}
                </label>
                <textarea
                  id="justification"
                  value={justification}
                  onChange={(event) => setJustification(event.target.value)}
                  // Validate on blur, not on every keystroke: an error that
                  // appears while someone is still typing is just nagging.
                  onBlur={() => setTouched(true)}
                  rows={3}
                  aria-invalid={touched && justificationTooShort}
                  aria-describedby="justification-help"
                  className={cn(
                    'w-full rounded-sm border bg-surface px-3 py-2 text-small text-text-primary outline-none transition-colors duration-fast placeholder:text-text-faint',
                    touched && justificationTooShort ? 'border-danger' : 'border-line-strong',
                  )}
                  placeholder="What you relied on, in your own words. This is read by an auditor, not by the system."
                />
                <p
                  id="justification-help"
                  className={cn(
                    'text-caption',
                    touched && justificationTooShort ? 'text-danger' : 'text-text-faint',
                  )}
                >
                  {touched && justificationTooShort
                    ? 'A justification is required — an auditor will read this line.'
                    : 'Written to the ledger alongside your identity and this evidence set.'}
                </p>
              </div>

              {record.isError ? (
                <ErrorState error={record.error} onRetry={() => record.mutate()} />
              ) : null}

              <div className="flex items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!reasonCode || justificationTooShort}
                  loading={record.isPending}
                  onClick={() => record.mutate()}
                >
                  {t('decision.record')}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setAction(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </CardBody>
    </Card>
  );
}
