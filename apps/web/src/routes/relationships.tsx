import { lazy, Suspense, useCallback, useState } from 'react';
import { Link, useParams } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Eye, ShieldAlert } from 'lucide-react';
import type { GraphEdge } from '@/types/domain';
import { repository } from '@/data';
import { istTimestamp } from '@/lib/format';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { ErrorState, Skeleton } from '@/components/ui/states';

const RelationshipGraphView = lazy(() =>
  import('@/components/graph/relationship-graph').then((m) => ({
    default: m.RelationshipGraphView,
  })),
);

/**
 * The Relationship Explorer.
 *
 * It opens from an escalation, never as casual browsing, and every view is
 * written to the ledger — a relationship graph of real businesses is exactly
 * the sort of tool that invites speculative use.
 *
 * A cluster is never presented as a conclusion. The copy says these bidders
 * are not independent on the following evidence, lists the specific edges, and
 * leaves the assessment to a vigilance officer. A shared auditor in a small
 * town is a coincidence far more often than it is a conspiracy.
 */
export function RelationshipsRoute(): JSX.Element {
  const { tenderId } = useParams({ from: '/tenders/$tenderId/relationships' });
  const [edge, setEdge] = useState<GraphEdge | null>(null);

  const graph = useQuery({
    queryKey: ['graph', tenderId],
    queryFn: () => repository.getGraph(tenderId),
  });

  const onSelectEdge = useCallback((next: GraphEdge | null) => setEdge(next), []);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to="/tenders/$tenderId"
            params={{ tenderId }}
            className="inline-flex items-center gap-1 text-small text-text-muted hover:text-text-primary"
          >
            <ArrowLeft aria-hidden className="h-3.5 w-3.5" />
            Back to the command center
          </Link>
          <h1 className="mt-1 text-h1 text-text-primary">Relationship explorer</h1>
          <p className="text-small text-text-muted">
            Opened from an escalation. This view is recorded in the audit ledger.
          </p>
        </div>
        <p className="inline-flex max-w-sm items-start gap-2 rounded-sm border border-info-border bg-info-soft px-3 py-2 text-small text-info">
          <Eye aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          Findings here never affect a compliance score. They route to vigilance with the specific
          edges attached as evidence.
        </p>
      </header>

      {graph.isPending ? (
        <Skeleton className="h-[460px] w-full" />
      ) : graph.isError ? (
        <ErrorState error={graph.error} onRetry={() => void graph.refetch()} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <Card className="overflow-hidden">
            <CardHeader
              title="Shared attributes"
              subtitle="edge thickness encodes signal weight; select an edge to see its sources"
            />
            <CardBody>
              <Suspense fallback={<Skeleton className="h-[460px] w-full" />}>
                <RelationshipGraphView graph={graph.data} onSelectEdge={onSelectEdge} />
              </Suspense>
            </CardBody>
          </Card>

          <div className="space-y-4">
            {graph.data.clusters.map((cluster) => (
              <Card key={cluster.cluster_id}>
                <CardHeader
                  title={
                    <span className="flex items-center gap-2">
                      <ShieldAlert aria-hidden className="h-4 w-4 text-danger" />
                      Not independent
                    </span>
                  }
                  subtitle={`modularity ${cluster.modularity.toFixed(2)}`}
                />
                <CardBody className="space-y-2">
                  <p className="text-small text-text-secondary">{cluster.summary}</p>
                  <ul className="space-y-1">
                    {cluster.bidder_ids.map((id) => {
                      const node = graph.data.nodes.find((n) => n.id === id);
                      return (
                        <li key={id} className="text-small text-text-primary">
                          {node?.label ?? id}
                        </li>
                      );
                    })}
                  </ul>
                </CardBody>
              </Card>
            ))}

            <Card>
              <CardHeader
                title="Edge inspector"
                subtitle={edge ? edge.signal : 'select an edge in the graph'}
              />
              <CardBody>
                {edge ? (
                  <div className="space-y-2">
                    {/* The two source records that produced the edge, side by
                        side — so a wrong link is visible and dismissible. */}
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
                      Weight: {edge.weight.replace('_', ' ').toLowerCase()}. Weights are evidence,
                      not verdicts — you can dismiss any edge.
                    </p>
                  </div>
                ) : (
                  <p className="text-small text-text-muted">
                    Selecting an edge shows the two source records that produced it.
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
