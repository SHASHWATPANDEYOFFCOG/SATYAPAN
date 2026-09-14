'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Loader2, ShieldAlert, ShieldCheck, UserRound } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useReducedMotion } from '@/hooks/useMediaQuery';
import { universe } from '@/data/universe';
import { TimeSeriesChart } from '@/components/charts/time-series-chart';
import { AnimatedNumber } from '@/components/charts/micro';

/**
 * The hero visualisation: the product actually running, not a screenshot.
 *
 * Three tabs, three real answers — the fan-out across sixteen government
 * sources, the officer's ranked queue, and the API contract underneath. The
 * pipeline tab replays a genuine verification, including the two sources that
 * degrade, because "what happens when a portal is down" is the first question
 * a procurement officer asks and the hero should answer it unprompted.
 */

type Tab = 'pipeline' | 'queue' | 'api';

const TABS: Array<{ id: Tab; label: string; hint: string }> = [
  { id: 'pipeline', label: 'Live verification', hint: '16 sources, one run' },
  { id: 'queue', label: 'Officer queue', hint: 'ranked by decision impact' },
  { id: 'api', label: 'Evidence contract', hint: 'every claim is sourced' },
];

export function HeroPipeline() {
  const [tab, setTab] = useState<Tab>('pipeline');

  return (
    <div className="rounded-xl border border-line-strong bg-surface/70 shadow-lg backdrop-blur-sm">
      <div
        role="tablist"
        aria-label="Product preview"
        className="flex items-center gap-1 overflow-x-auto border-b border-line p-1.5"
      >
        {TABS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              role="tab"
              type="button"
              aria-selected={active}
              aria-controls={`hero-panel-${item.id}`}
              id={`hero-tab-${item.id}`}
              onClick={() => setTab(item.id)}
              className={cn(
                'relative shrink-0 rounded-sm px-3 py-2 text-small transition-colors duration-fast',
                active ? 'text-text-primary' : 'text-text-muted hover:text-text-secondary',
              )}
            >
              {active ? (
                <span aria-hidden className="absolute inset-0 rounded-sm bg-surface-2" />
              ) : null}
              <span className="relative">{item.label}</span>
              <span className="relative ml-2 hidden font-mono text-caption text-text-faint sm:inline">
                {item.hint}
              </span>
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`hero-panel-${tab}`}
        aria-labelledby={`hero-tab-${tab}`}
        className="min-h-[340px] p-4"
      >
        {tab === 'pipeline' ? <PipelinePanel /> : null}
        {tab === 'queue' ? <QueuePanel /> : null}
        {tab === 'api' ? <ApiPanel /> : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

interface SourceState {
  id: string;
  label: string;
  state: 'pending' | 'ok' | 'degraded' | 'human';
  tier: string;
  rung: number;
}

const SOURCE_SCRIPT: SourceState[] = [
  { id: 'gem', label: 'GeM', state: 'ok', tier: 'T0', rung: 1 },
  { id: 'gstn', label: 'GSTN', state: 'ok', tier: 'T1', rung: 1 },
  { id: 'udyam', label: 'Udyam', state: 'ok', tier: 'T1', rung: 1 },
  { id: 'digilocker', label: 'DigiLocker', state: 'ok', tier: 'T0', rung: 2 },
  { id: 'pan', label: 'PAN / ITD', state: 'ok', tier: 'T1', rung: 1 },
  { id: 'mca21', label: 'MCA21', state: 'ok', tier: 'T1', rung: 1 },
  { id: 'debarment', label: 'Debarment', state: 'ok', tier: 'T1', rung: 1 },
  { id: 'banking', label: 'Banking', state: 'ok', tier: 'T1', rung: 1 },
  { id: 'bis', label: 'BIS', state: 'ok', tier: 'T2', rung: 3 },
  { id: 'icai', label: 'ICAI', state: 'ok', tier: 'T2', rung: 3 },
  { id: 'nsic', label: 'NSIC', state: 'ok', tier: 'T2', rung: 3 },
  { id: 'startup', label: 'DPIIT', state: 'ok', tier: 'T1', rung: 1 },
  { id: 'oem', label: 'OEM', state: 'ok', tier: 'T2', rung: 3 },
  { id: 'doc', label: 'Documents', state: 'ok', tier: 'T3', rung: 4 },
  { id: 'epfo', label: 'EPFO', state: 'degraded', tier: 'T3', rung: 4 },
  { id: 'esic', label: 'ESIC', state: 'human', tier: 'T4', rung: 5 },
];

function PipelinePanel() {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(reduced ? SOURCE_SCRIPT.length : 0);

  // Replays continuously, but slowly enough to read. The point is not motion;
  // it is that two of the sixteen do not answer cleanly, and the run completes
  // anyway with a lower coverage figure.
  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => {
      setStep((current) => (current >= SOURCE_SCRIPT.length ? 0 : current + 1));
    }, 340);
    return () => window.clearInterval(id);
  }, [reduced]);

  const resolved = SOURCE_SCRIPT.slice(0, step);
  const coverage = 58 + (step / SOURCE_SCRIPT.length) * 33;
  const done = step >= SOURCE_SCRIPT.length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
        {SOURCE_SCRIPT.map((source, i) => {
          const active = i < step;
          const current = resolved[i] ?? source;
          return (
            <div
              key={source.id}
              className={cn(
                'rounded-sm border px-2 py-1.5 transition-all duration-normal ease-enter',
                !active && 'border-line bg-surface-2/40 opacity-40',
                active && current.state === 'ok' && 'border-success-border bg-success-soft',
                active && current.state === 'degraded' && 'border-warning-border bg-warning-soft',
                active && current.state === 'human' && 'border-info-border bg-info-soft',
              )}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="truncate text-caption text-text-secondary">{source.label}</span>
                {!active ? (
                  <Loader2 aria-hidden className="h-3 w-3 shrink-0 animate-spin text-text-faint" />
                ) : current.state === 'ok' ? (
                  <ShieldCheck aria-hidden className="h-3 w-3 shrink-0 text-success" />
                ) : current.state === 'degraded' ? (
                  <ShieldAlert aria-hidden className="h-3 w-3 shrink-0 text-warning" />
                ) : (
                  <UserRound aria-hidden className="h-3 w-3 shrink-0 text-info" />
                )}
              </div>
              <p className="font-mono text-[10px] text-text-faint">
                {active ? `${current.tier} · rung ${current.rung}` : '—'}
              </p>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-sm border border-line bg-surface-2/60 px-3 py-2.5">
        <Stat label="Sources answered" value={resolved.filter((s) => s.state === 'ok').length} suffix=" / 16" />
        <Stat label="Coverage" value={coverage} decimals={1} suffix="%" />
        <div className="flex items-center gap-2 text-small">
          <span className="text-text-faint">Status</span>
          <span className={cn('font-medium', done ? 'text-success' : 'text-text-secondary')}>
            {done ? 'Complete in 2m 41s' : 'Verifying…'}
          </span>
        </div>
      </div>

      <p className="text-small text-text-muted">
        EPFO answered from a lower rung and ESIC did not answer at all. Neither blocked the run —
        they lowered the trust tier of the facts they would have established, and the coverage
        figure says so out loud.
      </p>
    </div>
  );
}

function Stat({
  label,
  value,
  decimals = 0,
  suffix,
}: {
  label: string;
  value: number;
  decimals?: number;
  suffix?: string;
}) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="text-caption uppercase tracking-wider text-text-faint">{label}</span>
      <AnimatedNumber
        value={value}
        decimals={decimals}
        suffix={suffix}
        className="text-h3 font-semibold text-text-primary"
      />
    </div>
  );
}

function QueuePanel() {
  const bidders = useMemo(
    () => [...universe().bidders].sort((a, b) => a.attention_rank - b.attention_rank).slice(0, 4),
    [],
  );

  return (
    <div className="space-y-2">
      <p className="text-caption uppercase tracking-wider text-text-faint">
        Needs your attention — ranked by decision impact, not by score
      </p>
      {bidders.map((bidder) => (
        <div
          key={bidder.bidder_id}
          className="flex flex-wrap items-center gap-3 rounded-sm border border-line bg-surface-2/50 px-3 py-2"
        >
          <div className="min-w-0 flex-1">
            <p className="truncate text-small font-medium text-text-primary">{bidder.legal_name}</p>
            <p className="truncate text-caption text-text-muted">
              {bidder.flags[0]?.detail ?? 'No exceptions'}
            </p>
          </div>
          {bidder.flags[0] ? (
            <span className="shrink-0 rounded border border-line-strong px-1.5 py-0.5 text-caption uppercase tracking-wide text-text-secondary">
              {bidder.flags[0].label}
            </span>
          ) : null}
          <div className="shrink-0 text-right">
            <p className="tabular font-mono text-small text-text-primary">
              {bidder.compliance.score.toFixed(1)}
            </p>
            <p className="tabular font-mono text-caption text-text-faint">
              cov {bidder.compliance.coverage.toFixed(0)}%
            </p>
          </div>
          <span
            className={cn(
              'shrink-0 rounded border px-1.5 py-0.5 font-mono text-caption uppercase',
              bidder.risk.level === 'CRITICAL' && 'border-danger-border bg-danger-soft text-danger',
              bidder.risk.level === 'HIGH' && 'border-saffron-border bg-saffron-soft text-saffron',
              bidder.risk.level === 'LOW' && 'border-success-border bg-success-soft text-success',
              bidder.risk.level === 'MODERATE' && 'border-warning-border bg-warning-soft text-warning',
            )}
          >
            {bidder.risk.level}
          </span>
        </div>
      ))}
      <p className="text-small text-text-muted">
        The bidder with the highest compliance score in this tender sits second, not last — because
        its paperwork is flawless and it shares a bank account with two co-bidders.
      </p>
    </div>
  );
}

const SNIPPET = `GET /v1/verifications/{run_id}/bidders/{bidder_id}

{
  "bidder": "Kaveri Pumps & Systems",
  "compliance": { "score": 87.5, "coverage": 95.8,
                  "interval": [86.6, 88.4] },
  "risk": { "level": "HIGH", "probability": 0.67 },
  "assertions": [
    {
      "claim": "Turnover FY 2024-25 on the CA certificate",
      "outcome": "SATISFIED",
      "rule_id": "TENDER.FIN.PRIOR_TURNOVER",
      "rule_version": 3,
      "tier": "T3",
      "fact_ids": ["FCT-00042", "FCT-00043"],
      "evidence_hashes": ["a3f9c1d8…7e42"],
      "retrieved_at": "2026-09-14T10:42:11+05:30"
    }
  ]
}

// An assertion with an empty fact_ids array is a
// contract violation and fails the CI invariant test.`;

function ApiPanel() {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(SNIPPET);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* a denied clipboard permission must not break the page */
    }
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-caption uppercase tracking-wider text-text-faint">
          Dossier response · the zero-assertion contract
        </p>
        <button
          type="button"
          onClick={() => void copy()}
          className="inline-flex items-center gap-1.5 rounded-sm border border-line px-2 py-1 text-caption text-text-muted transition-colors duration-fast hover:border-line-strong hover:text-text-primary"
        >
          {copied ? (
            <>
              <Check aria-hidden className="h-3 w-3 text-success" />
              Copied
            </>
          ) : (
            <>
              <Copy aria-hidden className="h-3 w-3" />
              Copy code
            </>
          )}
        </button>
      </div>
      <pre className="max-h-[300px] overflow-auto rounded-sm border border-line bg-bg/60 p-3 font-mono text-[11.5px] leading-relaxed text-text-secondary">
        <code>{SNIPPET}</code>
      </pre>
    </div>
  );
}

/** A small live chart used beneath the hero. */
export function HeroTrend() {
  const points = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        x: i,
        y: 58 - i * 1.7 + Math.sin(i / 2.2) * 3.4,
      })),
    [],
  );

  return (
    <TimeSeriesChart
      height={150}
      summary="Officer minutes spent per bidder, falling from roughly 58 to 12 as verification moves from browsing portals to reading a dossier."
      formatX={(x) => `W${Math.round(x) + 1}`}
      formatY={(y) => `${y.toFixed(0)}m`}
      zeroBaseline
      live
      series={[
        {
          id: 'minutes',
          label: 'Officer minutes per bidder',
          color: 'var(--series-1)',
          points,
          format: (v) => `${v.toFixed(1)} min`,
        },
      ]}
    />
  );
}
