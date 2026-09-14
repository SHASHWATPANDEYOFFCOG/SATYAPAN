'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Network } from 'lucide-react';
import type { BidderSummary, RiskLevel, SourceHealth, VerificationRun } from '@/types/domain';
import { repository } from '@/data';
import { cn } from '@/lib/cn';
import { inrScale, istDate } from '@/lib/format';
import { useT } from '@/i18n';
import { useEvidence } from '@/components/evidence/evidence-context';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/cards';
import { EmptyState, ErrorState, Skeleton, SkeletonRows } from '@/components/ui/states';
import { FlagChip, RiskBadge } from '@/components/domain/badges';
import { ComplianceScoreDisplay } from '@/components/domain/compliance-score';
import {
  ComplianceRiskMatrix,
  bandOf,
  type MatrixSelection,
} from '@/components/domain/compliance-risk-matrix';
import { RunStatusStrip, SourceHealthPanel } from '@/components/domain/source-health';
import { DecisionPanel } from './decision-panel';

/**
 * The Compliance Command Center — a work queue, not a dashboard.
 *
 * The default view answers one question: what needs your attention, in the
 * order that changes what you do. An officer opening this with forty bidders
 * and a deadline should have a first action within three seconds, which is why
 * the top of the page is a ranked list and the charts sit beside it.
 */
export function CommandCenterPage({ tenderId }: { tenderId: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const t = useT();

  const riskParam = params.get('risk');
  const bandParam = params.get('band');
  const bidderParam = params.get('bidder');

  const tenderQuery = useQuery({
    queryKey: ['tender', tenderId],
    queryFn: () => repository.getTender(tenderId),
  });
  const biddersQuery = useQuery({
    queryKey: ['bidders', tenderId],
    queryFn: () => repository.getBidders(tenderId),
  });
  const runQuery = useQuery({
    queryKey: ['run', tenderId],
    queryFn: () => repository.getRun(tenderId),
  });

  // Live deltas. Each event names exactly what changed; the view never
  // repaints wholesale on a tick.
  const [liveSources, setLiveSources] = useState<Record<string, SourceHealth>>({});
  const [liveCoverage, setLiveCoverage] = useState<number | null>(null);

  useEffect(() => {
    const unsubscribe = repository.subscribeRun(tenderId, (event) => {
      if (event.type === 'source') {
        setLiveSources((current) => ({ ...current, [event.source.source_id]: event.source }));
      } else if (event.type === 'coverage') {
        setLiveCoverage(event.coverage);
      }
    });
    return unsubscribe;
  }, [tenderId]);

  const run: VerificationRun | undefined = useMemo(() => {
    if (!runQuery.data) return undefined;
    return {
      ...runQuery.data,
      sources: runQuery.data.sources.map((s) => liveSources[s.source_id] ?? s),
      coverage: liveCoverage ?? runQuery.data.coverage,
    };
  }, [runQuery.data, liveSources, liveCoverage]);

  const setParams = useCallback(
    (mutate: (next: URLSearchParams) => void) => {
      const next = new URLSearchParams(params.toString());
      mutate(next);
      const qs = next.toString();
      router.replace(qs ? `/tenders/${tenderId}?${qs}` : `/tenders/${tenderId}`, { scroll: false });
    },
    [params, router, tenderId],
  );

  const selection: MatrixSelection | null = useMemo(() => {
    if (!riskParam || bandParam === null) return null;
    const band = Number(bandParam);
    if (!Number.isInteger(band) || band < 0 || band > 3) return null;
    return { risk: riskParam as RiskLevel, band };
  }, [riskParam, bandParam]);

  const setSelection = (next: MatrixSelection | null): void => {
    setParams((params_) => {
      if (next) {
        params_.set('risk', next.risk);
        params_.set('band', String(next.band));
      } else {
        params_.delete('risk');
        params_.delete('band');
      }
    });
  };

  const bidders = biddersQuery.data ?? [];

  const filtered = useMemo(() => {
    if (!selection) return bidders;
    return bidders.filter(
      (b) => b.risk.level === selection.risk && bandOf(b.compliance.score) === selection.band,
    );
  }, [bidders, selection]);

  const attention = filtered
    .filter((b) => b.flags.length > 0)
    .sort((a, b) => a.attention_rank - b.attention_rank);
  const routine = filtered.filter((b) => b.flags.length === 0);

  const selectedBidderId = bidderParam ?? attention[0]?.bidder_id ?? routine[0]?.bidder_id;
  const selectedBidder = bidders.find((b) => b.bidder_id === selectedBidderId);
  const hasCluster = bidders.some((b) => b.cluster_id);

  if (tenderQuery.isError) {
    return <ErrorState error={tenderQuery.error} onRetry={() => void tenderQuery.refetch()} />;
  }

  return (
    <div className="space-y-4">
      {tenderQuery.isPending ? (
        <Skeleton className="h-20 w-full" />
      ) : (
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-caption uppercase tracking-[0.16em] text-accent">
              {tenderQuery.data.gem_bid_no}
            </p>
            <h1 className="mt-1 text-h1 text-text-primary">{tenderQuery.data.title}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-small text-text-muted">
              <span>{tenderQuery.data.unit}</span>
              <span aria-hidden>·</span>
              <span>Bids opened {istDate(tenderQuery.data.bids_opened_at)}</span>
              <span aria-hidden>·</span>
              <span>{inrScale(tenderQuery.data.estimated_value_inr)} estimated</span>
              <span aria-hidden>·</span>
              <span>{tenderQuery.data.officer_name}</span>
            </p>
          </div>

          {/* Escalation-gated: the graph opens from a finding, never casually. */}
          {hasCluster ? (
            <Link
              href={`/tenders/${tenderId}/relationships`}
              className="inline-flex items-center gap-2 rounded-sm border border-danger-border bg-danger-soft px-3 py-2 text-small text-danger transition-colors duration-fast hover:border-danger"
            >
              <Network aria-hidden className="h-4 w-4" />
              Open relationship explorer
            </Link>
          ) : null}
        </header>
      )}

      {run ? (
        <RunStatusStrip run={run} className="rounded-sm border border-line bg-surface px-3 py-2" />
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          <Card>
            <CardHeader
              title={t('queue.title')}
              subtitle={t('queue.subtitle')}
              action={
                selection ? (
                  <Button variant="ghost" size="sm" onClick={() => setSelection(null)}>
                    {t('queue.clearFilter')}
                  </Button>
                ) : null
              }
            />
            <CardBody className="space-y-2 pt-3">
              {biddersQuery.isPending ? (
                <SkeletonRows rows={4} />
              ) : biddersQuery.isError ? (
                <ErrorState error={biddersQuery.error} onRetry={() => void biddersQuery.refetch()} />
              ) : attention.length === 0 && routine.length === 0 ? (
                <EmptyState
                  title={t('queue.empty')}
                  description="No bidder falls in the selected cell of the Compliance × Risk matrix."
                  action={
                    selection ? (
                      <Button variant="outline" size="sm" onClick={() => setSelection(null)}>
                        {t('queue.clearFilter')}
                      </Button>
                    ) : null
                  }
                />
              ) : (
                <>
                  {attention.map((bidder) => (
                    <QueueRow
                      key={bidder.bidder_id}
                      bidder={bidder}
                      tenderId={tenderId}
                      selected={bidder.bidder_id === selectedBidderId}
                      onSelect={() => setParams((n) => n.set('bidder', bidder.bidder_id))}
                    />
                  ))}

                  {routine.length > 0 ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-line bg-surface-2 px-3 py-2">
                      <p className="text-small text-text-muted">
                        {t('queue.furtherBidders', { count: routine.length })}
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setParams((n) => n.set('bidder', routine[0]!.bidder_id))}
                      >
                        {t('queue.open')}
                        <ChevronRight aria-hidden className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ) : null}
                </>
              )}
            </CardBody>
          </Card>

          {selectedBidder ? <DecisionPanel tenderId={tenderId} bidder={selectedBidder} /> : null}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Compliance × Risk" subtitle="two axes, never one blended number" />
            <CardBody className="pt-3">
              {biddersQuery.isPending ? (
                <Skeleton className="h-48 w-full" />
              ) : (
                <ComplianceRiskMatrix
                  bidders={bidders}
                  selection={selection}
                  onSelect={setSelection}
                />
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t('sources.title')} subtitle="degraded sources shown first" />
            <CardBody className="pt-3">
              {run ? <SourceHealthPanel sources={run.sources} /> : <SkeletonRows rows={3} />}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}

const ACTION_LABEL: Record<BidderSummary['primary_action'], string> = {
  REVIEW: 'Review',
  ESCALATE: 'Escalate',
  INSPECT: 'Inspect',
  QUALIFY: 'Qualify',
  OPEN: 'Open',
};

function QueueRow({
  bidder,
  tenderId,
  selected,
  onSelect,
}: {
  bidder: BidderSummary;
  tenderId: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const { open } = useEvidence();

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-3 rounded-sm border px-3 py-2.5 transition-colors duration-fast',
        selected
          ? 'border-accent-border bg-accent-soft'
          : 'border-line bg-surface hover:border-line-strong',
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className="min-w-0 flex-1 rounded text-left"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-body font-medium text-text-primary">
            {bidder.legal_name}
          </span>
          {bidder.enterprise_class === 'MICRO' || bidder.enterprise_class === 'SMALL' ? (
            <span className="rounded border border-line px-1.5 py-0.5 text-caption lowercase text-text-muted">
              {bidder.enterprise_class.toLowerCase()}
            </span>
          ) : null}
          {bidder.flags.map((flag) => (
            <FlagChip key={flag.kind} kind={flag.kind} label={flag.label} detail={flag.detail} />
          ))}
        </div>
        {bidder.flags[0] ? (
          <p className="mt-0.5 truncate text-small text-text-muted">{bidder.flags[0].detail}</p>
        ) : null}
      </button>

      <ComplianceScoreDisplay
        compliance={bidder.compliance}
        evidence={{ tenderId, bidderId: bidder.bidder_id }}
        size="sm"
      />

      <RiskBadge level={bidder.risk.level} />

      <Button
        variant={bidder.primary_action === 'ESCALATE' ? 'destructive' : 'secondary'}
        size="sm"
        onClick={() => open({ tenderId, bidderId: bidder.bidder_id })}
      >
        {ACTION_LABEL[bidder.primary_action]}
      </Button>
    </div>
  );
}
