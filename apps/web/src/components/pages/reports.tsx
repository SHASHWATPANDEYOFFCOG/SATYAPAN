'use client';

import { useMemo, useState } from 'react';
import { CalendarClock, Download, FileText, Printer, Share2 } from 'lucide-react';
import { universe } from '@/data/universe';
import { EXCEPTION_CATEGORIES, coverageSeries, rangeLabeller } from '@/data/analytics';
import { cn } from '@/lib/cn';
import { inrScale, istDate, istTimestamp, shortHash } from '@/lib/format';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/cards';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { TimeSeriesChart } from '@/components/charts/time-series-chart';
import { BarDistribution } from '@/components/charts/micro';
import { TierBadge, OutcomeChip } from '@/components/domain/badges';

/**
 * Reports: document-shaped, deliberately not a dashboard.
 *
 * A dashboard is read at a glance by someone who already has context. A report
 * is read cold, months later, by someone who does not — a CVC officer, a CAG
 * auditor, a successor in the post. So this page uses prose, a measured column
 * width, numbered sections and a real print stylesheet, because the artefact
 * that matters here often ends up on paper in a procurement file.
 */

const LIBRARY = [
  { id: 'r1', title: 'Tender evaluation — GeM/2026/B/4471299', kind: 'Evaluation', at: '2026-09-14T11:20:00+05:30', pages: 14 },
  { id: 'r2', title: 'Audit Defence Pack — GeM/2026/B/4470904', kind: 'Defence pack', at: '2026-09-12T16:02:00+05:30', pages: 38 },
  { id: 'r3', title: 'Quarterly fairness review — Q2 FY 2026–27', kind: 'Fairness', at: '2026-09-01T09:00:00+05:30', pages: 9 },
  { id: 'r4', title: 'Source availability review — August 2026', kind: 'Platform', at: '2026-09-01T09:00:00+05:30', pages: 6 },
];

export function ReportsPage() {
  const { toast } = useToast();
  const [scheduled, setScheduled] = useState(false);
  const world = useMemo(() => universe(), []);
  const coverage = useMemo(() => coverageSeries('30D'), []);
  const labelX = useMemo(() => rangeLabeller('30D'), []);

  const tender = world.tenders[0]!;
  const kaveri = world.dossiers['BDR-KAVERI']!;
  const decided = world.bidders.filter((b) => b.decision).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Understand"
        title="Reports"
        description="Document-shaped output for readers who arrive without context — and the one-click evidentiary bundle a CPSE attaches to a CVC reply."
        actions={
          <>
            <Button variant="outline" size="md" onClick={() => window.print()}>
              <Printer aria-hidden className="h-3.5 w-3.5" />
              Print
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() =>
                toast({
                  tone: 'success',
                  title: 'Audit Defence Pack exported',
                  detail: 'Signed PDF bundle with every fact, tier, hash and Merkle inclusion proof.',
                })
              }
            >
              <Download aria-hidden className="h-3.5 w-3.5" />
              Export Defence Pack
            </Button>
          </>
        }
      />

      {/* ---- Library ---- */}
      <section id="library" className="scroll-mt-20 no-print">
        <Card>
          <CardHeader title="Library" subtitle="generated and scheduled reports" />
          <CardBody className="space-y-1.5 pt-3">
            {LIBRARY.map((report) => (
              <div
                key={report.id}
                className="flex flex-wrap items-center gap-3 rounded-sm border border-line bg-surface-2/40 px-3 py-2"
              >
                <FileText aria-hidden className="h-4 w-4 shrink-0 text-text-faint" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-small font-medium text-text-primary">{report.title}</p>
                  <p className="text-caption text-text-muted">
                    {report.kind} · {report.pages} pages · {istTimestamp(report.at)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    toast({ tone: 'info', title: 'Share link copied', detail: report.title })
                  }
                >
                  <Share2 aria-hidden className="h-3.5 w-3.5" />
                  Share
                </Button>
              </div>
            ))}
          </CardBody>
        </Card>
      </section>

      {/* ---- The report itself: a document, not a dashboard ---- */}
      <article
        id="tender-report"
        className="scroll-mt-20 rounded-lg border border-line bg-surface px-5 py-8 sm:px-10 sm:py-12"
      >
        <header className="mx-auto max-w-[68ch] border-b border-line pb-6">
          <p className="font-mono text-caption uppercase tracking-[0.18em] text-accent">
            Tender evaluation report
          </p>
          <h2 className="mt-2 text-h1 leading-tight text-text-primary">{tender.title}</h2>
          <p className="mt-2 text-body text-text-secondary">
            {tender.gem_bid_no} · {tender.organisation}, {tender.unit}
          </p>
          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2 text-small sm:grid-cols-4">
            <Meta label="Bids opened">{istDate(tender.bids_opened_at)}</Meta>
            <Meta label="Estimated value">{inrScale(tender.estimated_value_inr)}</Meta>
            <Meta label="Bidders">{String(tender.bidder_count)}</Meta>
            <Meta label="Officer">{tender.officer_name}</Meta>
          </dl>
        </header>

        <div className="mx-auto mt-8 max-w-[68ch] space-y-8">
          <Section number="1" title="Summary">
            <p>
              Nine bidders were verified against a requirement set of eighteen applicable
              requirements, frozen and hashed at {istTimestamp(tender.bids_opened_at)} — before any
              bid content was read. Weighted coverage across the run was 91%. Two government sources
              did not answer at their authoritative rung, and the effect on coverage is stated in
              section 3 rather than absorbed silently.
            </p>
            <p>
              Of the nine, {decided} carry a recorded officer decision. Five exceptions were raised.
              No bidder was failed on evidence weaker than tier T1, and no automated action altered
              any bidder&apos;s status.
            </p>
          </Section>

          <Section number="2" title="Findings by bidder">
            <div className="not-prose space-y-2">
              {world.bidders
                .filter((b) => b.flags.length > 0)
                .sort((a, b) => a.attention_rank - b.attention_rank)
                .map((bidder) => (
                  <div key={bidder.bidder_id} className="rounded-sm border border-line px-3 py-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-small font-medium text-text-primary">
                        {bidder.legal_name}
                      </p>
                      <p className="tabular font-mono text-caption text-text-muted">
                        CS {bidder.compliance.score.toFixed(1)} · coverage{' '}
                        {bidder.compliance.coverage.toFixed(1)}% · risk {bidder.risk.level}
                      </p>
                    </div>
                    <p className="mt-0.5 text-small text-text-muted">
                      {bidder.flags.map((f) => f.detail).join(' · ')}
                    </p>
                  </div>
                ))}
            </div>
            <p>
              The highest compliance score in this tender belongs to a bidder carrying critical
              integrity risk. That combination is the reason compliance and risk are reported on two
              axes and never blended: a single merged percentage would have placed that bidder in
              the middle of the field.
            </p>
          </Section>

          <Section number="3" title="Coverage and what could not be established">
            <div className="not-prose my-4 rounded-md border border-line p-3">
              <TimeSeriesChart
                height={180}
                summary="Weighted coverage over thirty days, dipping when two government sources became unavailable."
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
            </div>
            <p>
              ESIC was unreachable for the duration of the run; its adapter fell to a queued human
              verification task and ESIC compliance is recorded as INDETERMINATE for every bidder.
              EPFO was degraded and answered from the bidder-supplied ECR challan, so EPFO facts
              carry tier T3 rather than T1.
            </p>
            <p>
              Neither outage blocked the run or failed a bidder. Both reduced coverage, and the
              reduction is reported rather than absorbed — coverage is a statement about this
              platform&apos;s reach, never about a supplier.
            </p>
          </Section>

          <Section number="4" title="Exception profile">
            <div className="not-prose my-4">
              <BarDistribution
                label="Exception categories"
                rows={EXCEPTION_CATEGORIES}
                formatValue={(v) => v.toFixed(0)}
              />
            </div>
            <p>
              The largest category across the period is requirements that could not be established.
              That is an integration-access problem, not a bidder-conduct problem, and it is the
              figure that will move most as formal source agreements are signed.
            </p>
          </Section>

          <Section number="5" title="Evidence sample">
            <p>
              Every assertion in this report resolves to a stored evidence object. One line, in full,
              as it appears in the dossier:
            </p>
            <div className="not-prose my-3 space-y-2 rounded-md border border-line bg-surface-2/50 p-3">
              {kaveri.assertions.slice(0, 3).map((assertion) => {
                const fact = kaveri.facts[assertion.fact_ids[0]];
                return (
                  <div key={assertion.assertion_id} className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <OutcomeChip outcome={assertion.outcome} />
                      <TierBadge tier={assertion.tier} />
                      <span className="text-small text-text-primary">{assertion.claim}</span>
                    </div>
                    <p className="break-anywhere font-mono text-caption text-text-faint">
                      {assertion.rule_id} v{assertion.rule_version} ·{' '}
                      {fact ? `${fact.evidence.source_id} · rung ${fact.evidence.rung} · ` : ''}
                      {shortHash(assertion.evidence_hashes[0], 16, 8)} ·{' '}
                      {istTimestamp(assertion.retrieved_at)}
                    </p>
                  </div>
                );
              })}
            </div>
          </Section>

          <Section number="6" title="Declaration">
            <p>
              No qualification or disqualification in this tender was made by the platform. Each
              recorded decision carries the officer&apos;s identity, a reason code, a written
              justification and the exact evidence set it was taken against, appended to a
              hash-chained ledger.
            </p>
            <p className="text-small text-text-muted">
              Requirement set hash{' '}
              <span className="break-anywhere font-mono">{tender.requirement_set_hash}</span>
            </p>
          </Section>
        </div>
      </article>

      {/* ---- Defence pack + schedule ---- */}
      <section id="defence-pack" className="scroll-mt-20 no-print grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Audit Defence Pack" subtitle="the artefact attached to a CVC reply" />
          <CardBody className="space-y-2 pt-3">
            <ul className="space-y-1.5 text-small text-text-secondary">
              {[
                'The requirement set with its hash and freeze timestamp',
                'Every fact with its source, tier, retrieval time and evidence hash',
                'The rule versions applied, pinned at decision time',
                'The computed score with its full derivation',
                'Every officer action with reason code and justification',
                'The Merkle inclusion proof for each ledger entry',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span aria-hidden className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                  {item}
                </li>
              ))}
            </ul>
            <Button
              variant="primary"
              size="sm"
              className="mt-2"
              onClick={() =>
                toast({
                  tone: 'success',
                  title: 'Audit Defence Pack exported',
                  detail: 'One signed PDF bundle. 38 pages.',
                })
              }
            >
              <Download aria-hidden className="h-3.5 w-3.5" />
              Export as signed PDF
            </Button>
          </CardBody>
        </Card>

        <Card id="schedule" className="scroll-mt-20">
          <CardHeader title="Scheduled reports" subtitle="delivered to the platform owner" />
          <CardBody className="space-y-3 pt-3">
            <div className="flex items-start gap-3 rounded-sm border border-line bg-surface-2/40 px-3 py-2">
              <CalendarClock aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-text-faint" />
              <div className="min-w-0 flex-1">
                <p className="text-small font-medium text-text-primary">
                  Quarterly fairness review
                </p>
                <p className="text-caption text-text-muted">
                  Exception and qualification rates by enterprise class, state and document language.
                </p>
              </div>
              <Button
                variant={scheduled ? 'secondary' : 'outline'}
                size="sm"
                onClick={() => {
                  setScheduled((v) => !v);
                  toast({
                    tone: 'info',
                    title: scheduled ? 'Schedule paused' : 'Scheduled quarterly',
                    detail: 'Next delivery 01 Oct 2026.',
                  });
                }}
              >
                {scheduled ? 'Scheduled' : 'Schedule'}
              </Button>
            </div>
            <p className="text-small text-text-muted">
              A fairness gap by enterprise class is treated as a defect in this platform, not a
              finding about suppliers. It almost certainly means extraction quality is being
              measured rather than compliance — which is why this report goes to the platform owner
              and not to an evaluation committee.
            </p>
          </CardBody>
        </Card>
      </section>
    </div>
  );
}

function Meta({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-caption uppercase tracking-wider text-text-faint">{label}</dt>
      <dd className="mt-0.5 text-text-primary">{children}</dd>
    </div>
  );
}

function Section({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h3 className="flex items-baseline gap-3 text-h3 text-text-primary">
        <span className="font-mono text-caption text-accent">{number}</span>
        {title}
      </h3>
      <div className={cn('mt-2 space-y-3 text-body leading-relaxed text-text-secondary')}>
        {children}
      </div>
    </section>
  );
}
