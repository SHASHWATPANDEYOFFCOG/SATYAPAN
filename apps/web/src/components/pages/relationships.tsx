'use client';

import { lazy, Suspense, useCallback, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Eye, ShieldAlert } from 'lucide-react';
import type { GraphEdge } from '@/types/domain';
import { repository } from '@/data';
import { cn } from '@/lib/cn';
import { istTimestamp } from '@/lib/format';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/cards';
import { ErrorState, Skeleton } from '@/components/ui/states';

// Cytoscape is ~440 kB. It loads only here, and only when this view opens.
const RelationshipGraphView = lazy(() =>
  import('@/components/graph/relationship-graph').then((m) => ({
    default: m.RelationshipGraphView,
  })),
);

const WEIGHT_TONE: Record<GraphEdge['weight'], string> = {
  VERY_HIGH: 'text-danger border-danger-border bg-danger-soft',
  HIGH: 'text-saffron border-saffron-border bg-saffron-soft',
  MODERATE: 'text-warning border-warning-border bg-warning-soft',
  WEAK: 'text-text-muted border-line bg-surface-2',
};

/**
 * The Relationship Explorer.
 *
 * It opens from an escalation, never as casual browsing, and every view is
 * written to the ledger — a relationship graph of real businesses is exactly
 * the sort of tool that invites speculative use.
 *
 * A cluster is never presented as a conclusion. The copy says these bidders are
 * not independent on the following evidence, lists the specific edges, and
 * leaves the assessment to a vigilance officer. A shared auditor in a small
 * town is a coincidence far more often than it is a conspiracy, which is why
 * the graph deliberately includes edges that did NOT cluster.
 */
export function RelationshipsPage({ tenderId }: { tenderId: string }) {
  const [edge, setEdge] = useState<GraphEdge | null>(null);

  const graph = useQuery({
    queryKey: ['graph', tenderId],
    queryFn: () => repository.getGraph(tenderId),
  });

  const onSelectEdge = useCallback((next: GraphEdge | null) => setEdge(next), []);

  const clustered = new Set(graph.data?.clusters.flatMap((c) => c.bidder_ids) ?? []);
  const unclustered =
    graph.data?.nodes.filter((n) => n.kind === 'BIDDER' && !clustered.has(n.id)) ?? [];

  return (
    <div className="space-y-4">
      <Link
        href={`/tenders/${tenderId}`}
        className="inline-flex items-center gap-1 text-small text-text-muted transition-colors duration-fast hover:text-text-primary"
      >
        <ArrowLeft aria-hidden className="h-3.5 w-3.5" />
        Back to the command center
      </Link>

      <PageHeader
        eyebrow="Escalation only · this view is recorded"
        title="Relationship explorer"
        description="Bidders are nodes, shared attributes are the nodes between them, and edge thickness is signal weight. Selecting an edge shows the two source records that produced it."
        actions={
          <p className="inline-flex max-w-sm items-start gap-2 rounded-sm border border-info-border bg-info-soft px-3 py-2 text-small text-info">
            <Eye aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
            Findings here never affect a compliance score. They route to vigilance with the specific
            edges attached.
          </p>
        }
      />

      {graph.isPending ? (
        <Skeleton className="h-[460px] w-full" />
      ) : graph.isError ? (
        <ErrorState error={graph.error} onRetry={() => void graph.refetch()} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          <Card className="overflow-hidden">
            <CardHeader
              title="Shared attributes"
              subtitle={`${graph.data.nodes.filter((n) => n.kind === 'BIDDER').length} bidders · ${graph.data.edges.length} edges`}
            />
            <CardBody className="pt-3">
              <Suspense fallback={<Skeleton className="h-[460px] w-full" />}>
                <RelationshipGraphView graph={graph.data} onSelectEdge={onSelectEdge} />
              </Suspense>
              <p className="mt-3 text-small text-text-muted">
                Drag to pan, scroll to zoom, click an edge to inspect it. On a touch device, tap an
                edge — every interaction here has a tap equivalent.
              </p>
            </CardBody>
          </Card>

          <div className="space-y-4">
            {graph.data.clusters.map((cluster) => (
              <Card key={cluster.cluster_id} className="border-danger-border/60">
                <CardHeader
                  title={
                    <span className="flex items-center gap-2">
                      <ShieldAlert aria-hidden className="h-4 w-4 text-danger" />
                      Not independent
                    </span>
                  }
                  subtitle={`modularity ${cluster.modularity.toFixed(2)}`}
                />
                <CardBody className="space-y-2 pt-3">
                  <p className="text-small text-text-secondary">{cluster.summary}</p>
                  <ul className="space-y-1">
                    {cluster.bidder_ids.map((id) => {
                      const node = graph.data.nodes.find((n) => n.id === id);
                      return (
                        <li
                          key={id}
                          className="rounded-sm border border-line bg-surface-2 px-2 py-1 text-small text-text-primary"
                        >
                          {node?.label ?? id}
                        </li>
                      );
                    })}
                  </ul>
                </CardBody>
              </Card>
            ))}

            {/* The hard negatives, said out loud. */}
            {unclustered.length > 0 ? (
              <Card>
                <CardHeader title="Connected but not clustered" subtitle="coincidence, on this evidence" />
                <CardBody className="space-y-2 pt-3">
                  {unclustered.map((node) => (
                    <p key={node.id} className="text-small text-text-secondary">
                      {node.label}
                    </p>
                  ))}
                  <p className="text-small text-text-muted">
                    These bidders share weak attributes — a statutory auditor, a pincode — with
                    members of the cluster. Weak signals are recorded and deliberately not acted on:
                    a shared auditor in a small town is a coincidence far more often than it is a
                    conspiracy.
                  </p>
                </CardBody>
              </Card>
            ) : null}

            <Card>
              <CardHeader
                title="Edge inspector"
                subtitle={edge ? edge.signal : 'select an edge in the graph'}
              />
              <CardBody className="pt-3">
                {edge ? (
                  <div className="space-y-2">
                    <span
                      className={cn(
                        'inline-block rounded border px-1.5 py-0.5 font-mono text-caption uppercase',
                        WEIGHT_TONE[edge.weight],
                      )}
                    >
                      {edge.weight.replace('_', ' ').toLowerCase()}
                    </span>

                    {edge.records.map((record) => (
                      <div
                        key={record.source_id}
                        className="rounded-sm border border-line bg-surface-2 px-3 py-2"
                      >
                        <p className="font-mono text-caption uppercase tracking-wider text-text-faint">
                          {record.source_id}
                        </p>
                        <p className="text-small text-text-primary">{record.label}</p>
                        <p className="text-small text-text-muted">{record.value}</p>
                        <p className="font-mono text-caption text-text-faint">
                          {istTimestamp(record.retrieved_at)}
                        </p>
                      </div>
                    ))}

                    <p className="text-caption text-text-muted">
                      Weights are evidence, not verdicts. You can dismiss any edge, and the cluster
                      is recomputed without it.
                    </p>
                  </div>
                ) : (
                  <p className="text-small text-text-muted">
                    Selecting an edge shows the two source records that produced it, side by side —
                    so a wrong link is visible and reversible rather than silently baked into the
                    data.
                  </p>
                )}
              </CardBody>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
