'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { ArrowDownRight, Zap } from 'lucide-react';
import type { SourceHealth } from '@/types/domain';
import { repository } from '@/data';
import { availabilitySeries, rangeLabeller } from '@/data/analytics';
import { cn } from '@/lib/cn';
import { Card, CardBody, CardHeader, MetricCard, PageHeader } from '@/components/ui/cards';
import { ErrorState, SkeletonRows } from '@/components/ui/states';
import { SourceRow } from '@/components/domain/source-health';
import { TierBadge } from '@/components/domain/badges';
import { TimeSeriesChart } from '@/components/charts/time-series-chart';
import { BarDistribution } from '@/components/charts/micro';

/**
 * Source health: the page that makes the degradation ladder legible.
 *
 * The composition is a ladder, because that is the actual mechanism. A source
 * that loses its API does not remove a capability — it moves a fact down a rung
 * and down a trust tier, and the compliance score absorbs that automatically.
 * Showing the rungs as a structure is what turns "EPFO is down" from an outage
 * into a stated, priced consequence.
 */

const RUNGS = [
  { rung: 1, label: 'Official API', tier: 'T0–T1', detail: 'Published endpoint with credentials — authoritative and structured.' },
  { rung: 2, label: 'Consented locker pull', tier: 'T0', detail: 'DigiLocker issued-document fetch against the bidder’s consent artefact.' },
  { rung: 3, label: 'Offline cryptographic verification', tier: 'T2', detail: 'Decode the QR, validate the PKCS#7 signature, recompute the checksum.' },
  { rung: 4, label: 'Forensic document read', tier: 'T3', detail: 'NETRA extracts the field and runs tamper detection. The value carries a confidence.' },
  { rung: 5, label: 'Human verification task', tier: 'T4', detail: 'Queued for the officer with the exact question and a deep link. Never silent.' },
] as const;

export function SourcesPage() {
  const sources = useQuery({ queryKey: ['sources'], queryFn: () => repository.getSourceHealth() });
  const availability = useMemo(() => availabilitySeries('30D'), []);
  const labelX = useMemo(() => rangeLabeller('30D'), []);

  const rows = sources.data ?? [];
  const ok = rows.filter((s) => s.status === 'OK');
  const degraded = rows.filter((s) => s.status !== 'OK');
  const atRungOne = rows.filter((s) => s.rung === 1).length;

  const rungDistribution = RUNGS.map((r) => ({
    id: `rung-${r.rung}`,
    label: `Rung ${r.rung} — ${r.label}`,
    value: rows.filter((s) => s.rung === r.rung).length,
    color:
      r.rung <= 2 ? 'var(--success)' : r.rung === 3 ? 'var(--series-2)' : r.rung === 4 ? 'var(--warning)' : 'var(--danger)',
    note: r.detail,
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Govern"
        title="Integration fabric"
        description="Sixteen government sources with sixteen availability profiles. A source that cannot be reached lowers a trust tier and lowers coverage — it never fails a bidder and never blocks a run."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Sources reachable" value={ok.length} suffix={` / ${rows.length}`} caption="answering cleanly right now" />
        <MetricCard label="Answering at rung 1" value={atRungOne} suffix={` / ${rows.length}`} caption="the authoritative path" />
        <MetricCard
          label="Degraded or unreachable"
          value={degraded.length}
          deltaIntent="lower-is-better"
          caption={degraded.map((d) => d.label).join(', ') || 'none'}
        />
        <MetricCard
          label="Human tasks queued"
          value={rows.reduce((s, r) => s + r.queued_human_tasks, 0)}
          caption="waiting on an officer, not on a machine"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Per-source state" subtitle="anything not answering cleanly sorts first" />
          <CardBody className="space-y-2 pt-3">
            {sources.isPending ? (
              <SkeletonRows rows={6} />
            ) : sources.isError ? (
              <ErrorState error={sources.error} onRetry={() => void sources.refetch()} />
            ) : (
              <>
                {degraded.map((source) => (
                  <SourceRow key={source.source_id} source={source} prominent />
                ))}
                {ok.map((source) => (
                  <CompactSource key={source.source_id} source={source} />
                ))}
              </>
            )}
          </CardBody>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="The degradation ladder" subtitle="each descent lowers the tier; none blocks the run" />
            <CardBody className="space-y-1.5 pt-3">
              {RUNGS.map((r) => {
                const count = rows.filter((s) => s.rung === r.rung).length;
                return (
                  <div
                    key={r.rung}
                    className={cn(
                      'rounded-sm border px-3 py-2',
                      count > 0 ? 'border-line-strong bg-surface-2' : 'border-line opacity-55',
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span className="tabular font-mono text-caption text-text-faint">
                        {r.rung}
                      </span>
                      <span className="text-small font-medium text-text-primary">{r.label}</span>
                      <span className="ml-auto font-mono text-caption text-text-faint">
                        {r.tier}
                      </span>
                      {count > 0 ? (
                        <span className="tabular rounded-full bg-accent-soft px-1.5 text-caption text-accent">
                          {count}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-caption text-text-muted">{r.detail}</p>
                  </div>
                );
              })}
              <p className="flex items-start gap-1.5 pt-1 text-small text-text-muted">
                <ArrowDownRight aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                The last rung is a human task, which is how the system can be honest about what it
                does not know rather than silently guessing.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Rung distribution" subtitle="where the sixteen sources are answering from" />
            <CardBody className="pt-3">
              <BarDistribution label="Sources by rung" rows={rungDistribution} />
            </CardBody>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader
          title="Availability, 30 days"
          subtitle="share of runs answered at rung 1"
          action={
            <span className="inline-flex items-center gap-1.5 text-caption text-text-muted">
              <Zap aria-hidden className="h-3 w-3 text-warning" />
              EPFO is the one to watch
            </span>
          }
        />
        <CardBody className="pt-3">
          <TimeSeriesChart
            height={220}
            summary="Percentage of runs answered at rung one over thirty days for GSTN, MCA21 and EPFO. GSTN and MCA21 hold above ninety percent; EPFO degrades steadily."
            formatX={labelX}
            formatY={(y) => `${y.toFixed(0)}%`}
            series={[
              { id: 'gstn', label: 'GSTN', color: 'var(--series-2)', points: availability.gstn, format: (v) => `${v.toFixed(1)}%` },
              { id: 'mca', label: 'MCA21', color: 'var(--series-4)', dash: '4 3', points: availability.mca, format: (v) => `${v.toFixed(1)}%` },
              { id: 'epfo', label: 'EPFO', color: 'var(--series-3)', dash: '2 3', points: availability.epfo, format: (v) => `${v.toFixed(1)}%` },
            ]}
          />
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="The honest position" subtitle="what is live and what is not" />
        <CardBody className="space-y-2 pt-3 text-small text-text-muted">
          <p>
            Four of the sixteen sources have a publicly reachable verification path today. The other
            twelve need a GSP licence, a DigiLocker partner registration or a ministry agreement.
          </p>
          <p>
            Those twelve run in <span className="font-mono text-text-secondary">SANDBOX</span> against
            mock portals that return the real response shapes — including their timeouts, their 429s
            and their malformed dates. Moving to production changes a base URL and a credential, and
            changes no code.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}

function CompactSource({ source }: { source: SourceHealth }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-sm border border-line bg-surface-2/40 px-3 py-1.5">
      <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-success" />
      <span className="text-small text-text-primary">{source.label}</span>
      <span className="font-mono text-caption text-text-faint">rung {source.rung}</span>
      <TierBadge tier={source.tier} />
      <span className="tabular ml-auto font-mono text-caption text-text-faint">
        {source.latency_ms !== null ? `${source.latency_ms} ms` : '—'}
      </span>
    </div>
  );
}
