'use client';

import { CheckCircle2, CircleAlert, CircleX } from 'lucide-react';
import { INCIDENTS, SERVICES, type ServiceStatus } from '@/data/analytics';
import { cn } from '@/lib/cn';
import { istTimestamp } from '@/lib/format';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/cards';

/**
 * The status page.
 *
 * Deliberately the quietest page in the product. A status page earns trust by
 * being boring and specific: what is up, for how long, and exactly what a
 * degradation costs. The impact line on each incident is the important part —
 * "EPFO is degraded" means nothing to an officer, while "EPFO facts now carry
 * tier T3 instead of T1 and scores reflect that automatically" means everything.
 */

const STATE: Record<ServiceStatus['state'], { label: string; icon: typeof CheckCircle2; className: string }> = {
  OPERATIONAL: { label: 'Operational', icon: CheckCircle2, className: 'text-success' },
  DEGRADED: { label: 'Degraded', icon: CircleAlert, className: 'text-warning' },
  OUTAGE: { label: 'Outage', icon: CircleX, className: 'text-danger' },
};

export function StatusPage() {
  const degraded = SERVICES.filter((s) => s.state !== 'OPERATIONAL');
  const allGood = degraded.length === 0;
  const open = INCIDENTS.filter((i) => !i.resolvedAt);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader eyebrow="Govern" title="Platform status" />

      {/* Headline */}
      <Card
        className={cn(
          'p-5',
          allGood ? 'border-success-border bg-success-soft' : 'border-warning-border bg-warning-soft',
        )}
      >
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className={cn(
              'h-2.5 w-2.5 shrink-0 rounded-full',
              allGood ? 'bg-success' : 'bg-warning animate-pulse-soft',
            )}
          />
          <div>
            <p className="text-h2 text-text-primary">
              {allGood ? 'All systems operational' : 'Partially degraded'}
            </p>
            <p className="mt-0.5 text-small text-text-muted">
              {allGood
                ? 'Every engine and every source is answering cleanly.'
                : `${degraded.map((d) => d.label).join(', ')} — no verification run is blocked.`}
            </p>
          </div>
        </div>
      </Card>

      {/* Services */}
      <Card>
        <CardHeader title="Services" subtitle="90-day uptime" />
        <CardBody className="space-y-1.5 pt-3">
          {SERVICES.map((service) => {
            const meta = STATE[service.state];
            return (
              <div
                key={service.id}
                className="flex flex-wrap items-center gap-3 rounded-sm border border-line bg-surface-2/40 px-3 py-2"
              >
                <meta.icon aria-hidden className={cn('h-4 w-4 shrink-0', meta.className)} />
                <div className="min-w-0 flex-1">
                  <p className="text-small font-medium text-text-primary">{service.label}</p>
                  <p className="text-caption text-text-muted">{service.note}</p>
                </div>
                <span className={cn('shrink-0 text-small', meta.className)}>{meta.label}</span>
                <span className="tabular shrink-0 font-mono text-caption text-text-faint">
                  {service.uptime90d.toFixed(2)}%
                </span>
              </div>
            );
          })}
        </CardBody>
      </Card>

      {/* Incidents */}
      <Card>
        <CardHeader
          title="Incident history"
          subtitle={open.length > 0 ? `${open.length} open` : 'nothing open'}
        />
        <CardBody className="space-y-4 pt-3">
          {INCIDENTS.map((incident) => (
            <article
              key={incident.id}
              className={cn(
                'rounded-md border px-3 py-3',
                incident.resolvedAt ? 'border-line' : 'border-warning-border bg-warning-soft/40',
              )}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-caption text-text-faint">{incident.id}</span>
                <h3 className="text-small font-medium text-text-primary">{incident.title}</h3>
                <span
                  className={cn(
                    'ml-auto rounded border px-1.5 py-0.5 text-caption uppercase tracking-wide',
                    incident.resolvedAt
                      ? 'border-success-border bg-success-soft text-success'
                      : 'border-warning-border text-warning',
                  )}
                >
                  {incident.resolvedAt ? 'resolved' : 'investigating'}
                </span>
              </div>

              <p className="mt-1.5 text-small text-text-secondary">
                <span className="text-text-faint">Impact: </span>
                {incident.impact}
              </p>

              <ol className="mt-3 space-y-2 border-l border-line pl-4">
                {incident.updates.map((update, i) => (
                  <li key={i} className="relative">
                    <span
                      aria-hidden
                      className="absolute -left-[21px] top-1.5 h-1.5 w-1.5 rounded-full bg-line-stronger"
                    />
                    <p className="font-mono text-caption text-text-faint">
                      {istTimestamp(update.at)}
                    </p>
                    <p className="text-small text-text-secondary">{update.text}</p>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}
