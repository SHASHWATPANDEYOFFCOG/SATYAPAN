'use client';

import { useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Download, Info } from 'lucide-react';
import {
  availabilitySeries,
  coverageSeries,
  cycleTimeSeries,
  exceptionSeries,
  EXCEPTION_CATEGORIES,
  FAIRNESS_ROWS,
  RANGES,
  STATE_ROWS,
  rangeLabeller,
  type RangeKey,
} from '@/data/analytics';
import { cn } from '@/lib/cn';
import { Card, CardBody, CardHeader, ChartCard, MetricCard, PageHeader } from '@/components/ui/cards';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { TimeSeriesChart } from '@/components/charts/time-series-chart';
import { BarDistribution, RadialGauge } from '@/components/charts/micro';
import { Tooltip } from '@/components/ui/tooltip';

/**
 * Analytics: an exploration workbench, not a dashboard.
 *
 * The dashboard says what is happening; this page is where you find out why.
 * Every chart answers a stated question, the time range is a real control that
 * morphs the data rather than reloading it, and the section that matters most
 * to the platform owner — fairness — is given the same weight as throughput.
 */
export function AnalyticsPage() {
  const router = useRouter();
  const params = useSearchParams();
  const { toast } = useToast();

  const range = (RANGES.includes(params.get('range') as RangeKey)
    ? (params.get('range') as RangeKey)
    : '30D') satisfies RangeKey;

  const setRange = useCallback(
    (next: RangeKey) => {
      const p = new URLSearchParams(params.toString());
      p.set('range', next);
      router.replace(`/analytics?${p.toString()}`, { scroll: false });
    },
    [params, router],
  );

  const labelX = useMemo(() => rangeLabeller(range), [range]);
  const cycle = useMemo(() => cycleTimeSeries(range), [range]);
  const coverage = useMemo(() => coverageSeries(range), [range]);
  const exceptions = useMemo(() => exceptionSeries(range), [range]);
  const availability = useMemo(() => availabilitySeries(range), [range]);

  const latestCoverage = coverage[coverage.length - 1]?.y ?? 0;
  const latestCycle = cycle.satyapan[cycle.satyapan.length - 1]?.y ?? 0;
  const totalRaised = exceptions.raised.reduce((s, p) => s + p.y, 0);
  const totalResolved = exceptions.resolved.reduce((s, p) => s + p.y, 0);

  const rangeControl = (
    <div role="group" aria-label="Time range" className="flex items-center gap-0.5 rounded-sm border border-line p-0.5">
      {RANGES.map((key) => (
        <button
          key={key}
          type="button"
          onClick={() => setRange(key)}
          aria-pressed={range === key}
          className={cn(
            'rounded-[6px] px-2.5 py-1 font-mono text-caption transition-colors duration-fast',
            range === key
              ? 'bg-accent text-accent-fg'
              : 'text-text-muted hover:bg-surface-2 hover:text-text-primary',
          )}
        >
          {key}
        </button>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Understand"
        title="Analytics"
        description="Why verification is behaving the way it is — throughput, what we could not check, where exceptions come from, and who is carrying them."
        actions={
          <>
            {rangeControl}
            <Button
              variant="outline"
              size="md"
              onClick={() =>
                toast({
                  tone: 'success',
                  title: 'Export queued',
                  detail: `Analytics for the ${range} window will be written to CSV.`,
                })
              }
            >
              <Download aria-hidden className="h-3.5 w-3.5" />
              Export
            </Button>
          </>
        }
      />

      {/* ---- Overview ---- */}
      <section id="overview" className="scroll-mt-20 space-y-4">
        <h2 className="sr-only">Overview</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Officer minutes / bidder"
            value={latestCycle}
            decimals={1}
            delta={latestCycle - (cycle.satyapan[0]?.y ?? latestCycle)}
            deltaIntent="lower-is-better"
            caption={`Manual baseline holds near ${(cycle.manual[cycle.manual.length - 1]?.y ?? 58).toFixed(0)}m`}
            spark={cycle.satyapan.map((p) => p.y)}
          />
          <MetricCard
            label="Weighted coverage"
            value={latestCoverage}
            decimals={1}
            suffix="%"
            delta={latestCoverage - (coverage[0]?.y ?? latestCoverage)}
            deltaIntent="higher-is-better"
            caption="Dips are source outages, not bidder behaviour"
            spark={coverage.map((p) => p.y)}
            sparkColor="var(--series-6)"
          />
          <MetricCard
            label="Exceptions raised"
            value={totalRaised}
            caption={`${totalResolved} resolved in the same window`}
            spark={exceptions.raised.map((p) => p.y)}
            sparkColor="var(--series-3)"
          />
          <MetricCard
            label="Relief applied unclaimed"
            value={FAIRNESS_ROWS.reduce((s, r) => s + r.reliefApplied, 0)}
            caption="Exemptions bidders were entitled to and never claimed"
            spark={[128, 164, 189, 211, 244, 288, 437]}
            sparkColor="var(--series-5)"
          />
        </div>
      </section>

      {/* ---- Cycle time ---- */}
      <section id="cycle-time" className="scroll-mt-20">
        <ChartCard
          title="Verification effort"
          subtitle="Question: is the officer actually getting time back?"
          action={rangeControl}
          footer={
            <p className="text-small text-text-muted">
              Substitute your own assumptions: 2,500 tenders a year, six responsive bidders each,
              fourteen surfaces per bidder. At sixty officer-minutes today against twelve, that is
              roughly <span className="tabular font-mono text-text-secondary">12,000</span> hours
              released for one CPSE — about 8.6 full-time equivalents down to 1.7.
            </p>
          }
        >
          <TimeSeriesChart
            height={280}
            summary={`Officer minutes per bidder over the ${range} window, comparing SATYAPAN against the manual baseline. The SATYAPAN line trends downward while the manual line stays flat.`}
            formatX={labelX}
            formatY={(y) => `${y.toFixed(0)}m`}
            zeroBaseline
            yLabel="Date"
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
      </section>

      {/* ---- Coverage ---- */}
      <section id="coverage" className="scroll-mt-20 grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <ChartCard
          title="Coverage"
          subtitle="Question: how much of what binds a bidder could we actually check?"
          footer={
            <p className="flex items-start gap-2 text-small text-text-muted">
              <Info aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              The dip is the EPFO degradation and the ESIC outage. Coverage is a statement about
              SATYAPAN&apos;s reach, never about the bidder — which is why it is plotted separately
              from compliance and never averaged into it.
            </p>
          }
        >
          <TimeSeriesChart
            height={240}
            summary={`Weighted coverage over the ${range} window, holding above ninety percent apart from a dip caused by two government sources becoming unavailable.`}
            formatX={labelX}
            formatY={(y) => `${y.toFixed(0)}%`}
            series={[
              {
                id: 'coverage',
                label: 'Weighted coverage',
                color: 'var(--series-6)',
                points: coverage,
                format: (v) => `${v.toFixed(1)}%`,
              },
            ]}
          />
        </ChartCard>

        <Card>
          <CardHeader title="Source availability" subtitle="share of runs answered at rung 1" />
          <CardBody className="pt-3">
            <TimeSeriesChart
              height={200}
              summary={`Percentage of runs answered at rung one by GSTN, MCA21 and EPFO over the ${range} window. EPFO degrades markedly while the others hold.`}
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
      </section>

      {/* ---- Exceptions ---- */}
      <section id="exceptions" className="scroll-mt-20 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <ChartCard
          title="Exceptions raised and resolved"
          subtitle="Question: is the queue draining, or growing?"
        >
          <TimeSeriesChart
            height={230}
            summary={`Exceptions raised against exceptions resolved over the ${range} window. The two lines track closely, meaning the queue is roughly stable.`}
            formatX={labelX}
            formatY={(y) => y.toFixed(0)}
            zeroBaseline
            series={[
              { id: 'raised', label: 'Raised', color: 'var(--series-3)', points: exceptions.raised },
              { id: 'resolved', label: 'Resolved', color: 'var(--series-5)', dash: '5 4', points: exceptions.resolved },
            ]}
          />
        </ChartCard>

        <Card>
          <CardHeader
            title="Where exceptions come from"
            subtitle="Question: which category is largest?"
          />
          <CardBody className="pt-3">
            <BarDistribution
              label="Exception categories by count"
              rows={EXCEPTION_CATEGORIES}
              formatValue={(v) => v.toFixed(0)}
            />
            <p className="mt-3 text-small text-text-muted">
              The largest category is not bidder misconduct. It is requirements we could not
              establish — which makes it a statement about integration access, and a target we can
              actually move.
            </p>
          </CardBody>
        </Card>
      </section>

      {/* ---- Fairness ---- */}
      <section id="fairness" className="scroll-mt-20">
        <Card>
          <CardHeader
            title="Fairness monitoring"
            subtitle="Question: is the system measuring compliance, or measuring scan quality?"
            action={
              <Tooltip content="A systematic gap by enterprise class is treated as a defect in SATYAPAN, not a finding about suppliers.">
                <span className="rounded border border-line px-1.5 py-0.5 text-caption uppercase tracking-wide text-text-faint">
                  platform owner view
                </span>
              </Tooltip>
            }
          />
          <CardBody className="pt-3">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-small">
                <caption className="sr-only">
                  Participation, exception rate, qualification rate and unclaimed relief by
                  enterprise class.
                </caption>
                <thead>
                  <tr className="border-b border-line text-left">
                    <th scope="col" className="px-3 py-2 text-caption uppercase tracking-wider text-text-faint">
                      Enterprise class
                    </th>
                    <th scope="col" className="px-3 py-2 text-right text-caption uppercase tracking-wider text-text-faint">
                      Participation
                    </th>
                    <th scope="col" className="px-3 py-2 text-right text-caption uppercase tracking-wider text-text-faint">
                      Exception rate
                    </th>
                    <th scope="col" className="px-3 py-2 text-right text-caption uppercase tracking-wider text-text-faint">
                      Qualified
                    </th>
                    <th scope="col" className="px-3 py-2 text-right text-caption uppercase tracking-wider text-text-faint">
                      Relief applied unclaimed
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {FAIRNESS_ROWS.map((row) => {
                    const elevated = row.exceptionRate > 13;
                    return (
                      <tr key={row.id} className="border-b border-line last:border-0">
                        <td className="px-3 py-2 text-text-primary">{row.label}</td>
                        <td className="tabular px-3 py-2 text-right font-mono text-text-secondary">
                          {row.participation.toFixed(1)}%
                        </td>
                        <td
                          className={cn(
                            'tabular px-3 py-2 text-right font-mono',
                            elevated ? 'text-saffron' : 'text-text-secondary',
                          )}
                        >
                          {row.exceptionRate.toFixed(1)}%
                          {elevated ? <span className="sr-only"> — elevated</span> : null}
                        </td>
                        <td className="tabular px-3 py-2 text-right font-mono text-text-secondary">
                          {row.qualifyRate.toFixed(1)}%
                        </td>
                        <td className="tabular px-3 py-2 text-right font-mono text-success">
                          {row.reliefApplied > 0 ? row.reliefApplied : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
              <RadialGauge
                value={18.4}
                max={25}
                size={104}
                label="Micro-enterprise exception rate"
                sublabel="micro"
                color="var(--saffron)"
              />
              <p className="text-small text-text-muted">
                Micro enterprises carry an exception rate roughly two and a half times that of large
                firms. The likeliest cause is not conduct — it is that a phone photograph of a
                certificate extracts at lower confidence than a born-digital PDF. That is exactly the
                bias an OCR-driven system introduces, and the asymmetry principle is what keeps it
                from becoming a rejection: uncertainty raises a question, never a failure.
              </p>
            </div>
          </CardBody>
        </Card>
      </section>

      {/* ---- Geography ---- */}
      <section id="geography" className="scroll-mt-20">
        <Card>
          <CardHeader
            title="Participation by state"
            subtitle="Schematic visualisation — ranked, not mapped"
            action={
              <span className="rounded border border-line px-1.5 py-0.5 text-caption uppercase tracking-wide text-text-faint">
                schematic
              </span>
            }
          />
          <CardBody className="pt-3">
            <BarDistribution
              label="Registered bidders by state"
              rows={STATE_ROWS.map((s) => ({
                id: s.id,
                label: s.label,
                value: s.bidders,
                color: s.exceptionRate > 16 ? 'var(--saffron)' : 'var(--series-1)',
                note: `${s.mseShare.toFixed(1)}% MSE · ${s.exceptionRate.toFixed(1)}% exception rate`,
              }))}
            />
            <p className="mt-3 text-small text-text-muted">
              This is deliberately a ranked chart and not a map of India. SATYAPAN has no verified
              boundary data, and an approximate map in a government tool is worse than no map — it
              invites conclusions the underlying data cannot support. States with an elevated
              exception rate are highlighted; they correlate with MSE share, which points back at
              scan quality rather than at conduct.
            </p>
          </CardBody>
        </Card>
      </section>
    </div>
  );
}
