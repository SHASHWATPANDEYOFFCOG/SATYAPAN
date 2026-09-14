import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import type { Tender } from '@/types/domain';
import { repository } from '@/data';
import { cn } from '@/lib/cn';
import { inrScale, istDate } from '@/lib/format';
import { Card } from '@/components/ui/card';
import { EmptyState, ErrorState, SkeletonRows } from '@/components/ui/states';

/**
 * Operations: a dense, professional table. Density is a feature here — the
 * user is a procurement officer scanning their whole workload, not a visitor
 * being introduced to a product.
 */

const STATUS_TONE: Record<Tender['status'], string> = {
  DRAFT: 'text-text-muted border-line',
  VERIFYING: 'text-info border-info-border bg-info-soft',
  UNDER_EVALUATION: 'text-saffron border-saffron-border bg-saffron-soft',
  DECIDED: 'text-success border-success-border bg-success-soft',
  SEALED: 'text-text-muted border-line bg-surface-2',
};

export function TendersRoute(): JSX.Element {
  const tenders = useQuery({ queryKey: ['tenders'], queryFn: () => repository.getTenders() });

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-h1 text-text-primary">Tenders</h1>
        <p className="text-small text-text-muted">
          Every tender you can evaluate, with what is outstanding on each.
        </p>
      </header>

      <Card className="overflow-hidden">
        {tenders.isPending ? (
          <div className="p-4">
            <SkeletonRows rows={5} />
          </div>
        ) : tenders.isError ? (
          <div className="p-4">
            <ErrorState error={tenders.error} onRetry={() => void tenders.refetch()} />
          </div>
        ) : tenders.data.length === 0 ? (
          <div className="p-4">
            <EmptyState title="No tenders" description="Nothing is assigned to you yet." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-small">
              <caption className="sr-only">Tenders assigned for evaluation</caption>
              <thead>
                <tr className="border-b border-line text-left">
                  <Th>GeM bid</Th>
                  <Th>Title</Th>
                  <Th>Unit</Th>
                  <Th className="text-right">Value</Th>
                  <Th className="text-right">Bidders</Th>
                  <Th className="text-right">Exceptions</Th>
                  <Th>Bids opened</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {tenders.data.map((tender) => (
                  <tr
                    key={tender.tender_id}
                    className="border-b border-line last:border-0 transition-colors duration-fast hover:bg-surface-2"
                  >
                    <td className="px-3 py-2.5">
                      <Link
                        to="/tenders/$tenderId"
                        params={{ tenderId: tender.tender_id }}
                        className="font-mono text-caption text-accent hover:underline"
                      >
                        {tender.gem_bid_no}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 text-text-primary">{tender.title}</td>
                    <td className="px-3 py-2.5 text-text-muted">{tender.unit}</td>
                    <td className="tabular px-3 py-2.5 text-right text-text-secondary">
                      {inrScale(tender.estimated_value_inr)}
                    </td>
                    <td className="tabular px-3 py-2.5 text-right text-text-secondary">
                      {tender.bidder_count}
                    </td>
                    <td
                      className={cn(
                        'tabular px-3 py-2.5 text-right',
                        tender.exception_count > 0 ? 'font-semibold text-saffron' : 'text-text-faint',
                      )}
                    >
                      {tender.exception_count}
                    </td>
                    <td className="px-3 py-2.5 text-text-muted">
                      {istDate(tender.bids_opened_at)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={cn(
                          'inline-block rounded border px-1.5 py-0.5 text-caption uppercase tracking-wide',
                          STATUS_TONE[tender.status],
                        )}
                      >
                        {tender.status.replace(/_/g, ' ').toLowerCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function Th({ children, className }: { children: ReactNode; className?: string }): JSX.Element {
  return (
    <th
      scope="col"
      className={cn(
        'px-3 py-2 text-caption font-medium uppercase tracking-wider text-text-faint',
        className,
      )}
    >
      {children}
    </th>
  );
}
