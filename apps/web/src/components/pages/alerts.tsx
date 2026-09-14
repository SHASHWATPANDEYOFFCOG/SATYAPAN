'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertOctagon, ArrowRight, Check, Info, TriangleAlert, UserPlus } from 'lucide-react';
import { ALERTS, type AlertRecord, type AlertSeverity, type AlertStatus } from '@/data/analytics';
import { cn } from '@/lib/cn';
import { istTimestamp } from '@/lib/format';
import { Card, PageHeader } from '@/components/ui/cards';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/drawer';
import { EmptyState } from '@/components/ui/states';
import { FilterBar, parseListParam, toggleInList, type Facet } from '@/components/ui/filter-bar';
import { useToast } from '@/components/ui/toast';
import { useEvidence } from '@/components/evidence/evidence-context';

/**
 * The exception and escalation queue.
 *
 * This page serves two roles at once, and the design has to keep them apart:
 * a procurement officer resolving compliance exceptions, and a vigilance
 * officer assessing integrity findings. Integrity items are visually distinct
 * throughout — a different accent, a different verb — because conflating
 * "this bidder is missing a challan" with "these bidders are not independent"
 * is how a tool starts making accusations on an officer's behalf.
 */

const SEVERITY_META: Record<
  AlertSeverity,
  { label: string; className: string; icon: typeof AlertOctagon }
> = {
  CRITICAL: { label: 'Critical', className: 'text-danger border-danger-border bg-danger-soft', icon: AlertOctagon },
  WARNING: { label: 'Warning', className: 'text-warning border-warning-border bg-warning-soft', icon: TriangleAlert },
  INFO: { label: 'Info', className: 'text-info border-info-border bg-info-soft', icon: Info },
};

const STATUS_META: Record<AlertStatus, string> = {
  OPEN: 'text-text-primary border-line-stronger',
  ACKNOWLEDGED: 'text-info border-info-border bg-info-soft',
  RESOLVED: 'text-success border-success-border bg-success-soft',
};

export function AlertsPage() {
  const router = useRouter();
  const params = useSearchParams();
  const { toast } = useToast();
  const { open: openEvidence } = useEvidence();

  const [local, setLocal] = useState<Record<string, AlertStatus>>({});

  const search = params.get('q') ?? '';
  const severities = parseListParam(params.get('severity'));
  const statuses = parseListParam(params.get('status'));
  const kinds = parseListParam(params.get('kind'));
  const selectedId = params.get('alert');

  const setParams = useCallback(
    (mutate: (next: URLSearchParams) => void) => {
      const next = new URLSearchParams(params.toString());
      mutate(next);
      const qs = next.toString();
      router.replace(qs ? `/alerts?${qs}` : '/alerts', { scroll: false });
    },
    [params, router],
  );

  const withLocal = useCallback(
    (alert: AlertRecord): AlertRecord => ({ ...alert, status: local[alert.id] ?? alert.status }),
    [local],
  );

  const rows = useMemo(() => ALERTS.map(withLocal), [withLocal]);

  const facets: Facet[] = useMemo(
    () => [
      {
        id: 'severity',
        label: 'Severity',
        options: (['CRITICAL', 'WARNING', 'INFO'] as const).map((s) => ({
          value: s,
          label: SEVERITY_META[s].label,
          count: rows.filter((a) => a.severity === s).length,
        })),
      },
      {
        id: 'status',
        label: 'Status',
        options: (['OPEN', 'ACKNOWLEDGED', 'RESOLVED'] as const).map((s) => ({
          value: s,
          label: s.toLowerCase(),
          count: rows.filter((a) => a.status === s).length,
        })),
      },
      {
        id: 'kind',
        label: 'Queue',
        options: [
          { value: 'COMPLIANCE', label: 'Compliance', count: rows.filter((a) => a.kind === 'COMPLIANCE').length },
          { value: 'INTEGRITY', label: 'Integrity (vigilance)', count: rows.filter((a) => a.kind === 'INTEGRITY').length },
          { value: 'PLATFORM', label: 'Platform', count: rows.filter((a) => a.kind === 'PLATFORM').length },
        ],
      },
    ],
    [rows],
  );

  const filtered = rows.filter((alert) => {
    if (severities.length && !severities.includes(alert.severity)) return false;
    if (statuses.length && !statuses.includes(alert.status)) return false;
    if (kinds.length && !kinds.includes(alert.kind)) return false;
    const needle = search.trim().toLowerCase();
    if (!needle) return true;
    return (
      alert.title.toLowerCase().includes(needle) ||
      alert.detail.toLowerCase().includes(needle) ||
      alert.id.toLowerCase().includes(needle) ||
      alert.source.toLowerCase().includes(needle)
    );
  });

  const selected = rows.find((a) => a.id === selectedId) ?? null;

  const act = (alert: AlertRecord, next: AlertStatus, verb: string): void => {
    setLocal((current) => ({ ...current, [alert.id]: next }));
    toast({
      tone: next === 'RESOLVED' ? 'success' : 'info',
      title: `${alert.id} ${verb}`,
      detail: 'Recorded to the audit ledger with your identity and the current evidence set.',
    });
  };

  const openCount = rows.filter((a) => a.status === 'OPEN').length;
  const criticalCount = rows.filter((a) => a.status !== 'RESOLVED' && a.severity === 'CRITICAL').length;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Response"
        title="Alerts & exceptions"
        description={`${openCount} open, ${criticalCount} of them critical. Compliance items are yours; integrity items belong to vigilance and are marked as such.`}
      />

      <FilterBar
        search={search}
        onSearch={(value) =>
          setParams((next) => {
            if (value) next.set('q', value);
            else next.delete('q');
          })
        }
        placeholder="Search alerts by title, detail, id or source…"
        facets={facets}
        selected={{ severity: severities, status: statuses, kind: kinds }}
        onToggle={(facetId, value) =>
          setParams((next) => {
            const updated = toggleInList(parseListParam(next.get(facetId)), value);
            if (updated.length) next.set(facetId, updated.join(','));
            else next.delete(facetId);
          })
        }
        onClear={() => router.replace('/alerts', { scroll: false })}
        trailing={
          <span className="tabular hidden text-small text-text-muted sm:block">
            {filtered.length} of {rows.length}
          </span>
        }
      />

      {filtered.length === 0 ? (
        <Card className="p-4">
          <EmptyState
            title="No alerts match this filter"
            description="Nothing here matches your current search and facets. Clearing them will bring the full queue back."
            action={
              <Button variant="outline" size="sm" onClick={() => router.replace('/alerts')}>
                Clear filters
              </Button>
            }
          />
        </Card>
      ) : (
        <ul className="space-y-2">
          {filtered.map((alert) => {
            const meta = SEVERITY_META[alert.severity];
            return (
              <li key={alert.id}>
                <Card
                  className={cn(
                    'transition-colors duration-fast hover:border-line-strong',
                    alert.kind === 'INTEGRITY' && 'border-l-2 border-l-info',
                    alert.status === 'RESOLVED' && 'opacity-70',
                  )}
                >
                  <div className="flex flex-wrap items-start gap-3 p-3">
                    <meta.icon
                      aria-hidden
                      className={cn('mt-0.5 h-4 w-4 shrink-0', meta.className.split(' ')[0])}
                    />

                    <button
                      type="button"
                      onClick={() => setParams((n) => n.set('alert', alert.id))}
                      className="min-w-0 flex-1 rounded text-left"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            'rounded border px-1.5 py-0.5 font-mono text-caption uppercase',
                            meta.className,
                          )}
                        >
                          {meta.label}
                        </span>
                        <span className="font-mono text-caption text-text-faint">{alert.id}</span>
                        <span
                          className={cn(
                            'rounded border px-1.5 py-0.5 text-caption uppercase tracking-wide',
                            STATUS_META[alert.status],
                          )}
                        >
                          {alert.status.toLowerCase()}
                        </span>
                        {alert.kind === 'INTEGRITY' ? (
                          <span className="rounded border border-info-border bg-info-soft px-1.5 py-0.5 text-caption uppercase tracking-wide text-info">
                            vigilance queue
                          </span>
                        ) : null}
                      </div>

                      <p className="mt-1.5 text-body font-medium text-text-primary">{alert.title}</p>
                      <p className="mt-0.5 text-small text-text-muted">{alert.detail}</p>
                      <p className="mt-1 font-mono text-caption text-text-faint">
                        {alert.source} · {istTimestamp(alert.raisedAt)}
                        {alert.assignee ? ` · ${alert.assignee}` : ' · unassigned'}
                      </p>
                    </button>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      {alert.status === 'OPEN' ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => act(alert, 'ACKNOWLEDGED', 'acknowledged')}
                        >
                          <UserPlus aria-hidden className="h-3.5 w-3.5" />
                          Acknowledge
                        </Button>
                      ) : null}
                      {alert.status !== 'RESOLVED' ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => act(alert, 'RESOLVED', 'resolved')}
                        >
                          <Check aria-hidden className="h-3.5 w-3.5" />
                          Resolve
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <Drawer
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setParams((n) => n.delete('alert'));
        }}
        width="lg"
        title={selected?.title ?? ''}
        description={
          selected ? (
            <span className="font-mono text-caption">
              {selected.id} · {selected.source} · {istTimestamp(selected.raisedAt)}
            </span>
          ) : undefined
        }
        footer={
          selected ? (
            <div className="flex flex-wrap gap-2">
              {selected.status !== 'RESOLVED' ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => act(selected, 'RESOLVED', 'resolved')}
                >
                  Resolve
                </Button>
              ) : null}
              {selected.bidderId && selected.tenderId ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    openEvidence({ tenderId: selected.tenderId!, bidderId: selected.bidderId! })
                  }
                >
                  Open evidence
                </Button>
              ) : null}
              {selected.tenderId ? (
                <Link href={`/tenders/${selected.tenderId}`}>
                  <Button variant="ghost" size="sm">
                    Go to tender
                    <ArrowRight aria-hidden className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              ) : null}
            </div>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-5">
            <p className="text-small text-text-secondary">{selected.detail}</p>

            {selected.kind === 'INTEGRITY' ? (
              <p className="rounded-sm border border-info-border bg-info-soft px-3 py-2 text-small text-info">
                This is an integrity finding. It does not affect any compliance score and is not a
                conclusion — it is evidence for a vigilance officer to assess.
              </p>
            ) : null}

            <section>
              <h3 className="mb-2 text-caption uppercase tracking-wider text-text-faint">
                Timeline
              </h3>
              <ol className="relative space-y-3 border-l border-line pl-4">
                {selected.timeline.map((entry, i) => (
                  <li key={i} className="relative">
                    <span
                      aria-hidden
                      className={cn(
                        'absolute -left-[21px] top-1.5 h-2 w-2 rounded-full',
                        i === selected.timeline.length - 1 ? 'bg-accent' : 'bg-line-stronger',
                      )}
                    />
                    <p className="font-mono text-caption text-text-faint">
                      {istTimestamp(entry.at)}
                    </p>
                    <p className="text-small text-text-primary">
                      <span className="font-medium">{entry.actor}</span> — {entry.event}
                    </p>
                  </li>
                ))}
              </ol>
            </section>

            <section>
              <h3 className="mb-2 text-caption uppercase tracking-wider text-text-faint">
                Recommended next step
              </h3>
              <p className="text-small text-text-secondary">
                {selected.kind === 'INTEGRITY'
                  ? 'Escalate to vigilance with the specific edges attached. Do not act on the compliance score — it is unaffected by this finding.'
                  : selected.severity === 'CRITICAL'
                    ? 'Review the governing assertion and record a decision with a reason code. This finding rests on tier T0–T1 evidence.'
                    : 'Seek clarification from the bidder, or resolve the indeterminate item once the source returns.'}
              </p>
            </section>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
