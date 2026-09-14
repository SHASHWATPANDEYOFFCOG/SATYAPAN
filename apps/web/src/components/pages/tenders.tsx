'use client';

import { useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowRight, ArrowUp, Download } from 'lucide-react';
import type { Tender } from '@/types/domain';
import { repository } from '@/data';
import { cn } from '@/lib/cn';
import { inrScale, istDate } from '@/lib/format';
import { Card, PageHeader } from '@/components/ui/cards';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/drawer';
import { EmptyState, ErrorState, SkeletonRows } from '@/components/ui/states';
import { FilterBar, parseListParam, toggleInList, type Facet } from '@/components/ui/filter-bar';
import { useToast } from '@/components/ui/toast';

/**
 * Operations: the officer's whole workload as one dense table.
 *
 * Density here is a feature. The user is a professional scanning everything
 * they own, not a visitor being introduced to a product, and a table that
 * shows eight tenders per screen instead of three is a table that gets used.
 *
 * All view state — search, facets, sort, page, selected row — lives in the URL.
 */

type SortKey = 'opened' | 'value' | 'bidders' | 'exceptions';

const STATUS_TONE: Record<Tender['status'], string> = {
  DRAFT: 'text-text-muted border-line',
  VERIFYING: 'text-info border-info-border bg-info-soft',
  UNDER_EVALUATION: 'text-saffron border-saffron-border bg-saffron-soft',
  DECIDED: 'text-success border-success-border bg-success-soft',
  SEALED: 'text-text-muted border-line bg-surface-2',
};

const PAGE_SIZE = 8;

export function TendersPage() {
  const router = useRouter();
  const params = useSearchParams();
  const { toast } = useToast();

  const search = params.get('q') ?? '';
  const statuses = parseListParam(params.get('status'));
  const units = parseListParam(params.get('unit'));
  const sort = (params.get('sort') as SortKey | null) ?? 'opened';
  const dir = params.get('dir') === 'asc' ? 'asc' : 'desc';
  const page = Math.max(1, Number(params.get('page') ?? 1));
  const selectedId = params.get('tender');

  const tenders = useQuery({ queryKey: ['tenders'], queryFn: () => repository.getTenders() });

  const setParams = useCallback(
    (mutate: (next: URLSearchParams) => void) => {
      const next = new URLSearchParams(params.toString());
      mutate(next);
      router.replace(`/tenders?${next.toString()}`, { scroll: false });
    },
    [params, router],
  );

  const onToggleFacet = useCallback(
    (facetId: string, value: string) => {
      setParams((next) => {
        const key = facetId;
        const current = parseListParam(next.get(key));
        const updated = toggleInList(current, value);
        if (updated.length) next.set(key, updated.join(','));
        else next.delete(key);
        next.delete('page');
      });
    },
    [setParams],
  );

  const rows = tenders.data ?? [];

  const facets: Facet[] = useMemo(
    () => [
      {
        id: 'status',
        label: 'Status',
        options: (['VERIFYING', 'UNDER_EVALUATION', 'DECIDED', 'SEALED'] as const).map((s) => ({
          value: s,
          label: s.replace(/_/g, ' ').toLowerCase(),
          count: rows.filter((t) => t.status === s).length,
        })),
      },
      {
        id: 'unit',
        label: 'Unit',
        options: Array.from(new Set(rows.map((t) => t.unit))).map((u) => ({
          value: u,
          label: u,
          count: rows.filter((t) => t.unit === u).length,
        })),
      },
    ],
    [rows],
  );

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const result = rows.filter((tender) => {
      if (statuses.length && !statuses.includes(tender.status)) return false;
      if (units.length && !units.includes(tender.unit)) return false;
      if (!needle) return true;
      return (
        tender.title.toLowerCase().includes(needle) ||
        tender.gem_bid_no.toLowerCase().includes(needle) ||
        tender.unit.toLowerCase().includes(needle) ||
        tender.officer_name.toLowerCase().includes(needle)
      );
    });

    const factor = dir === 'asc' ? 1 : -1;
    return [...result].sort((a, b) => {
      switch (sort) {
        case 'value':
          return (a.estimated_value_inr - b.estimated_value_inr) * factor;
        case 'bidders':
          return (a.bidder_count - b.bidder_count) * factor;
        case 'exceptions':
          return (a.exception_count - b.exception_count) * factor;
        default:
          return (
            (new Date(a.bids_opened_at).getTime() - new Date(b.bids_opened_at).getTime()) * factor
          );
      }
    });
  }, [rows, search, statuses, units, sort, dir]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const selected = rows.find((t) => t.tender_id === selectedId) ?? null;

  const onSort = (key: SortKey): void => {
    setParams((next) => {
      if (sort === key) next.set('dir', dir === 'asc' ? 'desc' : 'asc');
      else {
        next.set('sort', key);
        next.set('dir', 'desc');
      }
    });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Operations"
        title="Tenders"
        description="Every tender you can evaluate, with what is still outstanding on each. Filters live in the URL, so this view is shareable."
        actions={
          <Button
            variant="outline"
            size="md"
            onClick={() =>
              toast({
                tone: 'success',
                title: 'Export queued',
                detail: `${filtered.length} tenders will be written to CSV with the current filters applied.`,
              })
            }
          >
            <Download aria-hidden className="h-3.5 w-3.5" />
            Export
          </Button>
        }
      />

      <FilterBar
        search={search}
        onSearch={(value) =>
          setParams((next) => {
            if (value) next.set('q', value);
            else next.delete('q');
            next.delete('page');
          })
        }
        placeholder="Search by title, GeM bid number, unit or officer…"
        facets={facets}
        selected={{ status: statuses, unit: units }}
        onToggle={onToggleFacet}
        onClear={() => router.replace('/tenders', { scroll: false })}
        trailing={
          <span className="tabular hidden text-small text-text-muted sm:block">
            {filtered.length} of {rows.length}
          </span>
        }
      />

      <Card className="overflow-hidden">
        {tenders.isPending ? (
          <div className="p-4">
            <SkeletonRows rows={6} />
          </div>
        ) : tenders.isError ? (
          <div className="p-4">
            <ErrorState error={tenders.error} onRetry={() => void tenders.refetch()} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No tenders match this filter"
              description="Nothing here matches your current search and facets. Clearing them will bring the full list back."
              action={
                <Button variant="outline" size="sm" onClick={() => router.replace('/tenders')}>
                  Clear filters
                </Button>
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[940px] border-collapse text-small">
                <caption className="sr-only">
                  Tenders assigned for evaluation, sorted by {sort}, {dir}ending.
                </caption>
                <thead>
                  <tr className="border-b border-line">
                    <Th>GeM bid</Th>
                    <Th>Title</Th>
                    <Th>Unit</Th>
                    <Th sortable sorted={sort === 'value' ? dir : null} onSort={() => onSort('value')} align="right">
                      Value
                    </Th>
                    <Th sortable sorted={sort === 'bidders' ? dir : null} onSort={() => onSort('bidders')} align="right">
                      Bidders
                    </Th>
                    <Th
                      sortable
                      sorted={sort === 'exceptions' ? dir : null}
                      onSort={() => onSort('exceptions')}
                      align="right"
                    >
                      Exceptions
                    </Th>
                    <Th sortable sorted={sort === 'opened' ? dir : null} onSort={() => onSort('opened')}>
                      Bids opened
                    </Th>
                    <Th>Status</Th>
                    <Th><span className="sr-only">Actions</span></Th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((tender) => (
                    <tr
                      key={tender.tender_id}
                      className={cn(
                        'group border-b border-line transition-colors duration-fast last:border-0 hover:bg-surface-2/60',
                        selectedId === tender.tender_id && 'bg-accent-soft',
                      )}
                    >
                      <td className="px-3 py-2.5">
                        <button
                          type="button"
                          onClick={() => setParams((n) => n.set('tender', tender.tender_id))}
                          className="rounded font-mono text-caption text-accent hover:underline"
                        >
                          {tender.gem_bid_no}
                        </button>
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
                          tender.exception_count > 0
                            ? 'font-semibold text-saffron'
                            : 'text-text-faint',
                        )}
                      >
                        {tender.exception_count}
                      </td>
                      <td className="px-3 py-2.5 text-text-muted">
                        {istDate(tender.bids_opened_at)}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusPill status={tender.status} />
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <Link
                          href={`/tenders/${tender.tender_id}`}
                          className="inline-flex items-center gap-1 rounded text-caption text-text-faint transition-colors duration-fast group-hover:text-accent"
                        >
                          Open
                          <ArrowRight aria-hidden className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile: cards, not a crushed table */}
            <ul className="divide-y divide-line md:hidden">
              {visible.map((tender) => (
                <li key={tender.tender_id}>
                  <button
                    type="button"
                    onClick={() => setParams((n) => n.set('tender', tender.tender_id))}
                    className="w-full px-4 py-3 text-left"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-caption text-text-faint">
                        {tender.gem_bid_no}
                      </span>
                      <StatusPill status={tender.status} />
                    </div>
                    <p className="mt-1 text-small font-medium text-text-primary">{tender.title}</p>
                    <p className="mt-0.5 text-caption text-text-muted">
                      {tender.unit} · {tender.bidder_count} bidders ·{' '}
                      {tender.exception_count} exceptions · {inrScale(tender.estimated_value_inr)}
                    </p>
                  </button>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5">
              <p className="tabular text-caption text-text-muted">
                Showing {(current - 1) * PAGE_SIZE + 1}–
                {Math.min(current * PAGE_SIZE, filtered.length)} of {filtered.length}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={current <= 1}
                  onClick={() => setParams((n) => n.set('page', String(current - 1)))}
                >
                  Previous
                </Button>
                <span className="tabular font-mono text-caption text-text-faint">
                  {current} / {pageCount}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={current >= pageCount}
                  onClick={() => setParams((n) => n.set('page', String(current + 1)))}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      <Drawer
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setParams((n) => n.delete('tender'));
        }}
        title={selected?.title ?? ''}
        description={selected ? `${selected.gem_bid_no} · ${selected.unit}` : undefined}
        footer={
          selected ? (
            <Link
              href={`/tenders/${selected.tender_id}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-sm bg-accent px-4 py-2.5 text-small font-medium text-accent-fg transition-colors duration-fast hover:bg-accent-hover"
            >
              Open the command center
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          ) : null
        }
      >
        {selected ? (
          <dl className="space-y-3">
            <Row label="Status" value={<StatusPill status={selected.status} />} />
            <Row label="Organisation" value={selected.organisation} />
            <Row label="Procurement officer" value={selected.officer_name} />
            <Row label="Estimated value" value={inrScale(selected.estimated_value_inr)} />
            <Row label="Bids opened" value={istDate(selected.bids_opened_at)} />
            <Row label="Closes" value={istDate(selected.closes_at)} />
            <Row label="Bidders" value={String(selected.bidder_count)} />
            <Row
              label="Open exceptions"
              value={
                <span className={selected.exception_count > 0 ? 'text-saffron' : 'text-text-muted'}>
                  {selected.exception_count}
                </span>
              }
            />
            <div className="border-t border-line pt-3">
              <dt className="text-caption uppercase tracking-wider text-text-faint">
                Requirement set hash
              </dt>
              <dd className="break-anywhere mt-1 font-mono text-caption text-text-secondary">
                {selected.requirement_set_hash}
              </dd>
              <p className="mt-2 text-small text-text-muted">
                Frozen and hashed before any bid was read. That ordering is what proves the
                eligibility criteria were not reshaped around the bids received.
              </p>
            </div>
          </dl>
        ) : null}
      </Drawer>
    </div>
  );
}

function StatusPill({ status }: { status: Tender['status'] }) {
  return (
    <span
      className={cn(
        'inline-block shrink-0 rounded border px-1.5 py-0.5 text-caption uppercase tracking-wide',
        STATUS_TONE[status],
      )}
    >
      {status.replace(/_/g, ' ').toLowerCase()}
    </span>
  );
}

function Th({
  children,
  align = 'left',
  sortable = false,
  sorted = null,
  onSort,
}: {
  children: React.ReactNode;
  align?: 'left' | 'right';
  sortable?: boolean;
  sorted?: 'asc' | 'desc' | null;
  onSort?: () => void;
}) {
  return (
    <th
      scope="col"
      aria-sort={sorted ? (sorted === 'asc' ? 'ascending' : 'descending') : undefined}
      className={cn(
        'px-3 py-2 text-caption font-medium uppercase tracking-wider text-text-faint',
        align === 'right' ? 'text-right' : 'text-left',
      )}
    >
      {sortable ? (
        <button
          type="button"
          onClick={onSort}
          className={cn(
            'inline-flex items-center gap-1 rounded transition-colors duration-fast hover:text-text-secondary',
            align === 'right' && 'flex-row-reverse',
          )}
        >
          {children}
          {sorted === 'asc' ? (
            <ArrowUp aria-hidden className="h-3 w-3" />
          ) : sorted === 'desc' ? (
            <ArrowDown aria-hidden className="h-3 w-3" />
          ) : null}
        </button>
      ) : (
        children
      )}
    </th>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-small text-text-muted">{label}</dt>
      <dd className="text-small text-text-primary">{value}</dd>
    </div>
  );
}
