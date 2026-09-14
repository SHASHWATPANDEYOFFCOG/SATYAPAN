'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Bot, ShieldAlert, Sparkles } from 'lucide-react';
import { repository } from '@/data';
import { DEMO_TENDER_ID } from '@/data/universe';
import { ACTIVITY, ALERTS, cycleTimeSeries, coverageSeries } from '@/data/analytics';
import { cn } from '@/lib/cn';
import { istDate, istTimestamp } from '@/lib/format';
import { Card, CardBody, CardHeader, ChartCard, MetricCard, PageHeader } from '@/components/ui/cards';
import { ErrorState, SkeletonRows, Skeleton } from '@/components/ui/states';
import { Button } from '@/components/ui/button';
import { SourceHealthPanel, RunStatusStrip } from '@/components/domain/source-health';
import { ComplianceRiskMatrix, type MatrixSelection } from '@/components/domain/compliance-risk-matrix';
import { TimeSeriesChart } from '@/components/charts/time-series-chart';
import { RadialGauge } from '@/components/charts/micro';
import { useEvidence } from '@/components/evidence/evidence-context';

/**
 * The dashboard: situational awareness across every tender the officer owns.
 *
 * Its composition is a bento of unlike tiles, because the questions it answers
 * are unlike: what needs me now, how much am I getting through, what did the
 * system fail to check, and what changed while I was away. It is deliberately
 * NOT the Command Center — that page is one tender in depth; this one is the
 * whole desk at a glance.
 */
export function DashboardPage() {
  const { open } = useEvidence();
  const [matrix, setMatrix] = useState<MatrixSelection | null>(null);

  const tenders = useQuery({ queryKey: ['tenders'], queryFn: () => repository.getTenders() });
  const bidders = useQuery({
    queryKey: ['bidders', DEMO_TENDER_ID],
    queryFn: () => repository.getBidders(DEMO_TENDER_ID),
  });
  const run = useQuery({
    queryKey: ['run', DEMO_TENDER_ID],
    queryFn: () => repository.getRun(DEMO_TENDER_ID),
  });

  const cycle = useMemo(() => cycleTimeSeries('30D'), []);
  const coverage = useMemo(() => coverageSeries('30D'), []);

  const openAlerts = ALERTS.filter((a) => a.status !== 'RESOLVED');
  const critical = openAlerts.filter((a) => a.severity === 'CRITICAL');
  const activeTenders = (tenders.data ?? []).filter(
    (t) => t.status === 'UNDER_EVALUATION' || t.status === 'VERIFYING',
  );
  const indeterminateWeight = 8.4;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Wednesday · 14 September 2026"
        title="Good morning, R. Menon"
        description={`${activeTenders.length} tenders under evaluation, ${critical.length} critical exceptions waiting on you, and two government sources not answering cleanly.`}
        actions={
          <>
            <Link
              href="/ai"
              className="inline-flex items-center gap-2 rounded-sm border border-ai-border bg-ai-soft px-3 py-2 text-small text-ai transition-colors duration-fast hover:brightness-110"
            >
              <Bot aria-hidden className="h-4 w-4" />
              Ask the assistant
            </Link>
            <Link
              href={`/tenders/${DEMO_TENDER_ID}`}
              className="inline-flex items-center gap-2 rounded-sm bg-accent px-3 py-2 text-small font-medium text-accent-fg transition-colors duration-fast hover:bg-accent-hover"
            >
              Resume evaluation
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          </>
        }
      />

      {/* KPI row. Every tile that has evidence behind it is a door. */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Bidders awaiting decision"
          value={bidders.data?.filter((b) => !b.decision).length ?? 0}
          caption="Across all tenders assigned to you"
          spark={[14, 12, 15, 11, 9, 12, 9]}
        />
        <MetricCard
          label="Officer minutes / bidder"
          value={12.4}
          decimals={1}
          delta={-3.2}
          deltaIntent="lower-is-better"
          caption="30-day mean, against ~60 manual"
          spark={cycle.satyapan.slice(-14).map((p) => p.y)}
          sparkColor="var(--series-2)"
        />
        <MetricCard
          label="Weighted coverage"
          value={run.data?.coverage ?? 91}
          decimals={1}
          suffix="%"
          delta={-2.6}
          deltaIntent="higher-is-better"
          caption="Lowered by the ESIC outage"
          spark={coverage.slice(-14).map((p) => p.y)}
          sparkColor="var(--series-6)"
        />
        <MetricCard
          label="Open exceptions"
          value={openAlerts.length}
          delta={2}
          deltaIntent="lower-is-better"
          caption={`${critical.length} critical · ${openAlerts.length - critical.length} warning`}
          onOpen={() => open({ tenderId: DEMO_TENDER_ID, bidderId: 'BDR-HYDROFLOW' })}
          openLabel="Open the governing exception"
        />
      </div>

      {/* Main bento: unlike tiles, unlike spans. */}
      <div className="grid gap-4 xl:grid-cols-12">
        <ChartCard
          className="xl:col-span-8"
          title="Verification effort"
          subtitle="officer minutes per bidder, SATYAPAN against the manual baseline"
          action={
            <Link
              href="/analytics#cycle-time"
              className="text-small text-accent hover:underline"
            >
              Explore
            </Link>
          }
          footer={
            <p className="text-small text-text-muted">
              The gap is the product. The manual line is not falling because nothing about opening
              fourteen browser tabs gets faster with practice.
            </p>
          }
        >
          <TimeSeriesChart
            height={230}
            summary="Officer minutes per bidder over thirty days. SATYAPAN trends from roughly nineteen minutes down to twelve, while the manual baseline holds near fifty-eight."
            formatX={(x) => `D${Math.round(x) + 1}`}
            formatY={(y) => `${y.toFixed(0)}m`}
            zeroBaseline
            series={[
              {
                id: 'satyapan',
                label: 'With SATYAPAN',
                color: 'var(--series-1)',
                points: cycle.satyapan,
                format: (v) => `${v.toFixed(1)} min`,
              },
              {
                id: 'manual',
                label: 'Manual baseline',
                color: 'var(--series-3)',
                dash: '5 4',
                points: cycle.manual,
                format: (v) => `${v.toFixed(1)} min`,
              },
            ]}
          />
        </ChartCard>

        <Card className="xl:col-span-4">
          <CardHeader
            title="Compliance × Risk"
            subtitle="the tender in front of you"
            action={
              <Link href={`/tenders/${DEMO_TENDER_ID}`} className="text-small text-accent hover:underline">
                Open
              </Link>
            }
          />
          <CardBody>
            {bidders.isPending ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <ComplianceRiskMatrix
                bidders={bidders.data ?? []}
                selection={matrix}
                onSelect={setMatrix}
              />
            )}
          </CardBody>
        </Card>

        {/* What needs a human, in priority order */}
        <Card className="xl:col-span-5">
          <CardHeader
            title="Needs a decision"
            subtitle="ranked by decision impact"
            action={
              <Link href="/alerts" className="text-small text-accent hover:underline">
                All alerts
              </Link>
            }
          />
          <CardBody className="space-y-2">
            {openAlerts.slice(0, 4).map((alert) => (
              <Link
                key={alert.id}
                href={`/alerts?alert=${alert.id}`}
                className="block rounded-sm border border-line bg-surface-2/50 px-3 py-2 transition-colors duration-fast hover:border-line-strong"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      'rounded border px-1.5 py-0.5 font-mono text-caption uppercase',
                      alert.severity === 'CRITICAL'
                        ? 'border-danger-border bg-danger-soft text-danger'
                        : alert.severity === 'WARNING'
                          ? 'border-warning-border bg-warning-soft text-warning'
                          : 'border-info-border bg-info-soft text-info',
                    )}
                  >
                    {alert.severity}
                  </span>
                  <span className="font-mono text-caption text-text-faint">{alert.id}</span>
                  <span
                    className={cn(
                      'ml-auto rounded border border-line px-1.5 py-0.5 text-caption uppercase tracking-wide',
                      alert.kind === 'INTEGRITY' ? 'text-info' : 'text-text-muted',
                    )}
                  >
                    {alert.kind.toLowerCase()}
                  </span>
                </div>
                <p className="mt-1 text-small font-medium text-text-primary">{alert.title}</p>
                <p className="mt-0.5 line-clamp-2 text-small text-text-muted">{alert.detail}</p>
              </Link>
            ))}
          </CardBody>
        </Card>

        {/* Coverage gauge + what we could not check */}
        <Card className="xl:col-span-3">
          <CardHeader title="What we could not check" subtitle="shown as loudly as findings" />
          <CardBody className="flex flex-col items-center gap-3">
            <RadialGauge
              value={run.data?.coverage ?? 91}
              label="Weighted coverage"
              sublabel="coverage"
              color="var(--series-6)"
            />
            <p className="text-center text-small text-text-muted">
              <span className="tabular font-mono text-text-secondary">{indeterminateWeight}%</span>{' '}
              of the weighted requirement set is indeterminate — ESIC is unreachable and EPFO is
              answering from a lower rung.
            </p>
            <Link
              href="/sources"
              className="inline-flex items-center gap-1.5 text-small text-accent hover:underline"
            >
              Source health
              <ArrowRight aria-hidden className="h-3.5 w-3.5" />
            </Link>
          </CardBody>
        </Card>

        {/* Source health */}
        <Card className="xl:col-span-4">
          <CardHeader title="Integration fabric" subtitle="degraded sources first" />
          <CardBody>
            {run.isPending ? (
              <SkeletonRows rows={3} />
            ) : run.isError ? (
              <ErrorState error={run.error} onRetry={() => void run.refetch()} />
            ) : (
              <>
                <RunStatusStrip run={run.data} className="mb-3" />
                <SourceHealthPanel sources={run.data.sources} />
              </>
            )}
          </CardBody>
        </Card>

        {/* Tenders */}
        <Card className="xl:col-span-7">
          <CardHeader
            title="Your tenders"
            subtitle={`${activeTenders.length} under evaluation`}
            action={
              <Link href="/tenders" className="text-small text-accent hover:underline">
                All tenders
              </Link>
            }
          />
          <CardBody className="space-y-2">
            {tenders.isPending ? (
              <SkeletonRows rows={3} />
            ) : tenders.isError ? (
              <ErrorState error={tenders.error} onRetry={() => void tenders.refetch()} />
            ) : (
              activeTenders.map((tender) => (
                <Link
                  key={tender.tender_id}
                  href={`/tenders/${tender.tender_id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-line bg-surface-2/40 px-3 py-2.5 transition-colors duration-fast hover:border-line-strong"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-caption text-text-faint">{tender.gem_bid_no}</p>
                    <p className="truncate text-small font-medium text-text-primary">
                      {tender.title}
                    </p>
                    <p className="text-caption text-text-muted">
                      {tender.unit} · opened {istDate(tender.bids_opened_at)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-5 text-right">
                    <div>
                      <p className="tabular text-h3 text-text-primary">{tender.bidder_count}</p>
                      <p className="text-caption uppercase tracking-wider text-text-faint">bidders</p>
                    </div>
                    <div>
                      <p
                        className={cn(
                          'tabular text-h3',
                          tender.exception_count > 0 ? 'text-saffron' : 'text-text-muted',
                        )}
                      >
                        {tender.exception_count}
                      </p>
                      <p className="text-caption uppercase tracking-wider text-text-faint">
                        exceptions
                      </p>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </CardBody>
        </Card>

        {/* AI insight — clearly marked as model-written, and cited */}
        <Card className="border-ai-border/60 xl:col-span-5">
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <Sparkles aria-hidden className="h-4 w-4 text-ai" />
                Assistant insight
              </span>
            }
            subtitle="composed from rule outcomes — every sentence traces to a fact"
          />
          <CardBody className="space-y-3">
            <p className="text-small text-text-secondary">
              Three bidders on GeM/2026/B/4471299 carry the highest compliance scores in the tender
              and the highest integrity risk. All three satisfy every requirement; none of the three
              is independent of the other two.
            </p>
            <p className="text-small text-text-muted">
              Cited: <span className="font-mono text-caption">DRISHTI cluster CLU-001</span> ·{' '}
              <span className="font-mono text-caption">TENDER.INTEGRITY.INDEPENDENCE</span> ·{' '}
              modularity 0.71
            </p>
            <div className="flex flex-wrap gap-2">
              <Link href={`/tenders/${DEMO_TENDER_ID}/relationships`}>
                <Button variant="outline" size="sm">
                  <ShieldAlert aria-hidden className="h-3.5 w-3.5" />
                  Open relationship explorer
                </Button>
              </Link>
              <Link href="/ai">
                <Button variant="ghost" size="sm">
                  Ask a follow-up
                </Button>
              </Link>
            </div>
          </CardBody>
        </Card>

        {/* Activity */}
        <Card className="xl:col-span-12">
          <CardHeader title="Recent activity" subtitle="every entry is a ledger event" />
          <CardBody>
            <ol className="space-y-0">
              {ACTIVITY.slice(0, 6).map((item, i) => (
                <li
                  key={item.id}
                  className={cn(
                    'flex flex-wrap items-baseline gap-x-2 gap-y-0.5 py-2',
                    i > 0 && 'border-t border-line',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'h-1.5 w-1.5 shrink-0 translate-y-[-1px] rounded-full',
                      item.kind === 'decision' && 'bg-accent',
                      item.kind === 'run' && 'bg-series-2',
                      item.kind === 'rule' && 'bg-series-4',
                      item.kind === 'system' && 'bg-warning',
                    )}
                  />
                  <span className="text-small font-medium text-text-primary">{item.actor}</span>
                  <span className="text-small text-text-muted">{item.action}</span>
                  <span className="text-small text-text-secondary">{item.subject}</span>
                  <span className="ml-auto font-mono text-caption text-text-faint">
                    {istTimestamp(item.at)}
                  </span>
                </li>
              ))}
            </ol>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
