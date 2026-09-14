import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { repository } from '@/data';
import { istDate } from '@/lib/format';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { ErrorState, SkeletonRows } from '@/components/ui/states';
import { RunStatusStrip, SourceRow } from '@/components/domain/source-health';

/**
 * The officer's entry point.
 *
 * Deliberately concise: this is an authenticated internal tool, not a
 * marketing page. It says what the platform is in one line, puts the officer
 * one click from their work, and shows one honest live surface — the real
 * source-health state — rather than a decorative hero.
 */
export function OverviewRoute(): JSX.Element {
  const tenders = useQuery({ queryKey: ['tenders'], queryFn: () => repository.getTenders() });
  const sources = useQuery({ queryKey: ['sources'], queryFn: () => repository.getSourceHealth() });
  const run = useQuery({
    queryKey: ['run', 'TND-4471299'],
    queryFn: () => repository.getRun('TND-4471299'),
  });

  const active = (tenders.data ?? []).filter(
    (t) => t.status === 'UNDER_EVALUATION' || t.status === 'VERIFYING',
  );

  return (
    <div className="space-y-6">
      <section className="max-w-3xl space-y-3">
        <h1 className="text-h1 text-text-primary">
          Every assertion carries its proof.
        </h1>
        <p className="text-body text-text-secondary">
          SATYAPAN pulls the authoritative record from every government source it can reach, reads
          each uploaded document with a forensic eye, and hands you a dossier in which every value
          is one click from the page it was read off. It recommends and evidences. You decide — and
          the decision, its reason and the exact evidence set are sealed to the audit ledger.
        </p>
        <p className="flex items-center gap-2 text-small text-text-muted">
          <ShieldCheck aria-hidden className="h-4 w-4 text-success" />
          No requirement is ever failed on evidence weaker than an authoritative source.
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader
            title="Your tenders"
            subtitle={`${active.length} under evaluation`}
            action={
              <Link
                to="/tenders"
                className="inline-flex items-center gap-1 rounded-sm px-2 py-1 text-small text-accent hover:underline"
              >
                All tenders
                <ArrowRight aria-hidden className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <CardBody className="space-y-2">
            {tenders.isPending ? (
              <SkeletonRows rows={3} />
            ) : tenders.isError ? (
              <ErrorState error={tenders.error} onRetry={() => void tenders.refetch()} />
            ) : (
              active.map((tender) => (
                <Link
                  key={tender.tender_id}
                  to="/tenders/$tenderId"
                  params={{ tenderId: tender.tender_id }}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-line bg-surface px-3 py-2.5 transition-colors duration-fast hover:border-line-strong"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-caption text-text-faint">{tender.gem_bid_no}</p>
                    <p className="truncate text-body text-text-primary">{tender.title}</p>
                    <p className="text-small text-text-muted">
                      {tender.unit} · bids opened {istDate(tender.bids_opened_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-right">
                    <div>
                      <p className="tabular text-h3 text-text-primary">{tender.bidder_count}</p>
                      <p className="text-caption uppercase tracking-wider text-text-faint">
                        bidders
                      </p>
                    </div>
                    <div>
                      <p
                        className={
                          tender.exception_count > 0
                            ? 'tabular text-h3 text-saffron'
                            : 'tabular text-h3 text-text-muted'
                        }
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

        <Card>
          <CardHeader title="Integration fabric" subtitle="live source state" />
          <CardBody className="space-y-3">
            {run.data ? <RunStatusStrip run={run.data} /> : null}
            {sources.isPending ? (
              <SkeletonRows rows={3} />
            ) : sources.isError ? (
              <ErrorState error={sources.error} onRetry={() => void sources.refetch()} />
            ) : (
              <div className="space-y-2">
                {sources.data
                  .filter((s) => s.status !== 'OK')
                  .map((source) => (
                    <SourceRow key={source.source_id} source={source} prominent />
                  ))}
                <p className="text-small text-text-muted">
                  A source that cannot be reached lowers the trust tier of the facts it would have
                  established, and lowers coverage. It never fails a bidder and never blocks a run.
                </p>
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
