'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { useReducedMotion } from '@/hooks/useMediaQuery';

/**
 * The pipeline, told as a scroll.
 *
 * Four stages, and the visualisation on the right transforms as each becomes
 * active: scattered records converge into one identity, the identity is tested
 * against rules, and the result is sealed. The transformation IS the argument —
 * SATYAPAN's claim is that it turns sixteen disconnected records into one
 * defensible decision, and a static diagram cannot show a transformation.
 *
 * Under reduced motion the stages simply render in sequence with no sticky
 * behaviour, which reads perfectly well as a list.
 */

export interface Stage {
  id: string;
  index: string;
  title: string;
  body: string;
  detail: string;
}

export const STAGES: Stage[] = [
  {
    id: 'ingest',
    index: '01',
    title: 'Ingest',
    body: 'A bid package lands: thirty to two hundred pages of mixed-quality PDFs, and a set of identifiers the bidder typed themselves.',
    detail: 'SETU fans out across sixteen government sources. Each answers at whatever rung it can.',
  },
  {
    id: 'understand',
    index: '02',
    title: 'Understand',
    body: 'Every page is read with a forensic eye — and every extracted value keeps the coordinates it was read from.',
    detail: 'NETRA runs extraction and seven tamper detectors as siblings, so a suspect document still yields its fields.',
  },
  {
    id: 'resolve',
    index: '03',
    title: 'Resolve',
    body: 'Sixteen records about "a bidder" become one identity — and the links between different bidders become visible.',
    detail: 'DRISHTI links probabilistically and reversibly. A link is a scored assertion, never a silent merge.',
  },
  {
    id: 'adjudicate',
    index: '04',
    title: 'Adjudicate & seal',
    body: 'The tender’s own eligibility clauses run as versioned rules, evaluated as of the bid submission date.',
    detail: 'NYAYA decides deterministically. LEKHA seals the evidence. The officer decides, with a reason on the record.',
  },
];

export function Scrollytelling() {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const refs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    if (reduced) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const index = Number((entry.target as HTMLElement).dataset.index);
            if (!Number.isNaN(index)) setActive(index);
          }
        }
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 },
    );
    for (const el of refs.current) if (el) observer.observe(el);
    return () => observer.disconnect();
  }, [reduced]);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12">
      {/* Narrative column, with the progress rail */}
      <div className="flex gap-5">
        <ProgressRail active={active} />
        <div className="min-w-0 flex-1">
          {STAGES.map((stage, i) => (
            <div
              key={stage.id}
              data-index={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              className={cn(
                'py-10 transition-opacity duration-emphasis lg:min-h-[62vh] lg:py-16',
                !reduced && active !== i ? 'opacity-45' : 'opacity-100',
              )}
            >
              <p className="font-mono text-caption tracking-[0.18em] text-accent">{stage.index}</p>
              <h3 className="mt-2 text-h2 text-text-primary">{stage.title}</h3>
              <p className="mt-3 max-w-md text-body text-text-secondary">{stage.body}</p>
              <p className="mt-3 max-w-md text-small text-text-muted">{stage.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Sticky visualisation */}
      <div className="hidden lg:block">
        <div className="sticky top-24 h-[440px]">
          <StageVisual active={active} />
        </div>
      </div>
    </div>
  );
}

function ProgressRail({ active }: { active: number }) {
  return (
    <div aria-hidden className="relative hidden w-4 shrink-0 sm:block">
      <div className="absolute left-1/2 top-12 h-[calc(100%-96px)] w-px -translate-x-1/2 bg-line-strong" />
      <div className="sticky top-1/2 flex -translate-y-1/2 flex-col items-center gap-4">
        {STAGES.map((stage, i) => (
          <span
            key={stage.id}
            className={cn(
              'h-2 w-2 rounded-full transition-all duration-normal ease-enter',
              i === active
                ? 'scale-150 bg-accent shadow-[0_0_0_4px_var(--accent-soft)]'
                : i < active
                  ? 'bg-accent/50'
                  : 'bg-line-stronger',
            )}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * One SVG that transforms across the four stages: scattered document nodes
 * converge on a single resolved identity, rules light up against it, and the
 * whole thing is sealed into a chained ledger block.
 */
function StageVisual({ active }: { active: number }) {
  const SOURCES = [
    { x: 46, y: 60, label: 'GSTN' },
    { x: 40, y: 128, label: 'Udyam' },
    { x: 54, y: 196, label: 'MCA21' },
    { x: 44, y: 264, label: 'PAN' },
    { x: 62, y: 332, label: 'Docs' },
  ];
  const HUB = { x: 236, y: 196 };
  const RULES = [
    { y: 96, label: 'GST active', ok: true },
    { y: 152, label: 'Udyam matches', ok: true },
    { y: 208, label: 'Not debarred', ok: true },
    { y: 264, label: 'Turnover', ok: false },
  ];

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-line-strong bg-surface/60 backdrop-blur-sm">
      <svg viewBox="0 0 440 400" className="h-full w-full" role="img" aria-label="How the pipeline transforms scattered records into one sealed decision">
        <defs>
          <linearGradient id="flow" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.1" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.75" />
          </linearGradient>
        </defs>

        {/* Edges: drawn from stage 1 onward */}
        {SOURCES.map((s, i) => (
          <path
            key={s.label}
            d={`M ${s.x + 26} ${s.y} C 140 ${s.y}, 160 ${HUB.y}, ${HUB.x - 26} ${HUB.y}`}
            fill="none"
            stroke="url(#flow)"
            strokeWidth={active >= 2 ? 2 : 1.2}
            style={{
              opacity: active >= 1 ? 1 : 0.18,
              transition: 'opacity 500ms cubic-bezier(0.16,1,0.3,1), stroke-width 500ms',
              transitionDelay: `${i * 60}ms`,
            }}
          />
        ))}

        {/* Source nodes */}
        {SOURCES.map((s, i) => (
          <g
            key={`node-${s.label}`}
            style={{
              opacity: active >= 0 ? 1 : 0.3,
              transform: active >= 2 ? 'translateX(6px)' : 'translateX(0)',
              transition: 'transform 600ms cubic-bezier(0.16,1,0.3,1)',
              transitionDelay: `${i * 50}ms`,
            }}
          >
            <rect
              x={s.x - 22}
              y={s.y - 13}
              width={52}
              height={26}
              rx={6}
              fill="var(--surface-2)"
              stroke={active >= 1 ? 'var(--accent-border)' : 'var(--border)'}
              strokeWidth={1}
            />
            <text
              x={s.x + 4}
              y={s.y + 4}
              textAnchor="middle"
              className="fill-[var(--text-muted)] font-mono text-[9px]"
            >
              {s.label}
            </text>
          </g>
        ))}

        {/* The resolved identity */}
        <g
          style={{
            opacity: active >= 2 ? 1 : 0.28,
            transition: 'opacity 500ms cubic-bezier(0.16,1,0.3,1)',
          }}
        >
          <circle
            cx={HUB.x}
            cy={HUB.y}
            r={active >= 2 ? 30 : 22}
            fill="var(--surface-elevated)"
            stroke={active >= 2 ? 'var(--accent)' : 'var(--border-strong)'}
            strokeWidth={2}
            style={{ transition: 'r 500ms cubic-bezier(0.16,1,0.3,1)' }}
          />
          <text
            x={HUB.x}
            y={HUB.y + 4}
            textAnchor="middle"
            className="fill-[var(--text-primary)] font-mono text-[10px]"
          >
            entity
          </text>
        </g>

        {/* Rules evaluating */}
        {RULES.map((rule, i) => (
          <g
            key={rule.label}
            style={{
              opacity: active >= 3 ? 1 : 0,
              transform: active >= 3 ? 'translateX(0)' : 'translateX(-10px)',
              transition: 'opacity 420ms ease-out, transform 420ms cubic-bezier(0.16,1,0.3,1)',
              transitionDelay: `${i * 90}ms`,
            }}
          >
            <rect
              x={322}
              y={rule.y - 14}
              width={96}
              height={28}
              rx={6}
              fill={rule.ok ? 'var(--success-soft)' : 'var(--warning-soft)'}
              stroke={rule.ok ? 'var(--success-border)' : 'var(--warning-border)'}
            />
            <text
              x={370}
              y={rule.y + 4}
              textAnchor="middle"
              className={cn('font-mono text-[9px]', rule.ok ? 'fill-[var(--success)]' : 'fill-[var(--warning)]')}
            >
              {rule.label}
            </text>
            <path
              d={`M ${HUB.x + 32} ${HUB.y} C 290 ${HUB.y}, 300 ${rule.y}, 320 ${rule.y}`}
              fill="none"
              stroke={rule.ok ? 'var(--success-border)' : 'var(--warning-border)'}
              strokeWidth={1.2}
            />
          </g>
        ))}

        {/* The seal */}
        <g
          style={{
            opacity: active >= 3 ? 1 : 0,
            transition: 'opacity 500ms ease-out',
            transitionDelay: '420ms',
          }}
        >
          <rect x={300} y={330} width={120} height={34} rx={7} fill="var(--accent-soft)" stroke="var(--accent-border)" />
          <text x={360} y={351} textAnchor="middle" className="fill-[var(--accent)] font-mono text-[9px]">
            sealed · hash-chained
          </text>
        </g>
      </svg>

      <p className="absolute bottom-3 left-4 right-4 font-mono text-caption text-text-faint">
        {STAGES[active]?.index} — {STAGES[active]?.title}
      </p>
    </div>
  );
}
