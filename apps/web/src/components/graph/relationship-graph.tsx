'use client';

import { useEffect, useRef, useState } from 'react';
import type { Core } from 'cytoscape';
import type { GraphEdge, RelationshipGraph } from '@/types/domain';
import { Skeleton } from '@/components/ui/states';

/**
 * DRISHTI's subgraph.
 *
 * Bidders are nodes, shared attributes are intermediate nodes, and edge
 * thickness encodes signal weight. Cytoscape is heavy, so it is imported
 * dynamically here and never lands in the entry bundle — this view is opened
 * from an escalation, rarely, by one role.
 *
 * The wording throughout is a design decision, not copywriting: this component
 * never says "collusion". It says these bidders are not independent, and it
 * lists the evidence for that claim so the officer can dismiss any edge.
 */

const WEIGHT_WIDTH: Record<GraphEdge['weight'], number> = {
  VERY_HIGH: 5,
  HIGH: 3.5,
  MODERATE: 2,
  WEAK: 1,
};

export function RelationshipGraphView({
  graph,
  onSelectEdge,
}: {
  graph: RelationshipGraph;
  onSelectEdge: (edge: GraphEdge | null) => void;
}): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const coreRef = useRef<Core | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let disposed = false;

    void (async () => {
      const cytoscape = (await import('cytoscape')).default;
      if (disposed || !containerRef.current) return;

      const style = getComputedStyle(document.documentElement);
      const token = (name: string): string => style.getPropertyValue(name).trim();

      const core = cytoscape({
        container: containerRef.current,
        elements: [
          ...graph.nodes.map((node) => ({
            data: { id: node.id, label: node.label, kind: node.kind, cluster: node.cluster_id ?? '' },
          })),
          ...graph.edges.map((edge) => ({
            data: {
              id: edge.id,
              source: edge.source,
              target: edge.target,
              weight: WEIGHT_WIDTH[edge.weight],
              signal: edge.signal,
            },
          })),
        ],
        style: [
          {
            selector: 'node[kind = "BIDDER"]',
            style: {
              'background-color': token('--surface-elevated') || '#fff',
              'border-color': token('--border-stronger') || '#999',
              'border-width': 2,
              label: 'data(label)',
              color: token('--text-primary') || '#000',
              'font-size': '11px',
              'text-valign': 'bottom',
              'text-margin-y': 6,
              width: 46,
              height: 46,
            },
          },
          {
            selector: 'node[cluster != ""]',
            style: { 'border-color': token('--danger') || '#b91c1c', 'border-width': 3 },
          },
          {
            selector: 'node[kind = "ATTRIBUTE"]',
            style: {
              shape: 'round-rectangle',
              'background-color': token('--saffron-soft') || '#fff7ed',
              'border-color': token('--saffron-border') || '#fed7aa',
              'border-width': 1,
              label: 'data(label)',
              color: token('--text-secondary') || '#333',
              'font-size': '10px',
              'text-valign': 'center',
              'text-wrap': 'wrap',
              'text-max-width': '110px',
              width: 130,
              height: 34,
            },
          },
          {
            selector: 'edge',
            style: {
              width: 'data(weight)',
              'line-color': token('--border-stronger') || '#999',
              'curve-style': 'bezier',
              opacity: 0.75,
            },
          },
          {
            selector: 'edge:selected',
            style: { 'line-color': token('--accent') || '#4f46e5', opacity: 1 },
          },
        ],
        layout: { name: 'cose', animate: false, padding: 24, nodeRepulsion: () => 12000 },
        minZoom: 0.4,
        maxZoom: 2.5,
      });

      core.on('select', 'edge', (event) => {
        const id = event.target.id() as string;
        onSelectEdge(graph.edges.find((e) => e.id === id) ?? null);
      });
      core.on('unselect', 'edge', () => onSelectEdge(null));

      coreRef.current = core;
      setLoading(false);
    })();

    return () => {
      disposed = true;
      coreRef.current?.destroy();
      coreRef.current = null;
    };
  }, [graph, onSelectEdge]);

  return (
    <div className="relative h-[460px] w-full overflow-hidden rounded-sm border border-line bg-surface">
      {loading ? <Skeleton className="absolute inset-0 h-full w-full" /> : null}
      <div ref={containerRef} className="h-full w-full" role="img" aria-label="Relationship graph" />
    </div>
  );
}
