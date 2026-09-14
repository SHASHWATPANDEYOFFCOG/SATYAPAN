'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { useReducedMotion } from '@/hooks/useMediaQuery';
import {
  areaPath,
  easeOut,
  extent,
  lerpPoints,
  linearScale,
  monotonePath,
  resample,
  ticks,
  type Point,
  type Series,
} from './primitives';

/**
 * The interactive time-series chart.
 *
 * Three things make this behave like analytics software rather than a picture
 * of data:
 *
 *   1. A crosshair that reports EVERY series at the hovered instant, not just
 *      the line under the cursor. "What was latency doing when errors spiked"
 *      is the actual question, and one value cannot answer it.
 *   2. Dataset changes MORPH. Switching 7D → 90D interpolates the old path
 *      into the new one, so the eye tracks a continuous change instead of
 *      re-reading a chart that blinked.
 *   3. Live points enter at the leading edge with a pulse on the latest
 *      reading only — the rest of the chart does not repaint on a tick.
 *
 * Accessibility: the SVG carries a described summary, and every chart exposes
 * its underlying numbers through a real table behind a disclosure. A chart
 * nobody can read with a screen reader is decoration.
 */

const MARGIN = { top: 16, right: 16, bottom: 24, left: 44 };

export interface TimeSeriesChartProps {
  series: Series[];
  height?: number;
  /** Formats an x value for the axis and tooltip header. */
  formatX: (x: number) => string;
  formatY?: (y: number) => string;
  /** Forces the y domain to start at zero where that is the honest baseline. */
  zeroBaseline?: boolean;
  /** Pulses the final point of the first series. */
  live?: boolean;
  className?: string;
  /** Describes what the chart answers, for screen readers and the caption. */
  summary: string;
  yLabel?: string;
}

export function TimeSeriesChart({
  series,
  height = 260,
  formatX,
  formatY = (v) => v.toFixed(0),
  zeroBaseline = false,
  live = false,
  className,
  summary,
  yLabel,
}: TimeSeriesChartProps) {
  const reduced = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);
  const gradientId = useId();

  // Responsive without a layout thrash: one observer, one state write.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width;
      if (next && Math.abs(next - width) > 1) setWidth(next);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [width]);

  // Every series is resampled to a common grid so they share an x index and
  // can be morphed and crosshair-read together.
  const RESOLUTION = 64;
  const target = useMemo(
    () => series.map((s) => resample(s.points, RESOLUTION)),
    [series],
  );

  const rendered = useMorph(target, reduced);

  const innerW = Math.max(80, width - MARGIN.left - MARGIN.right);
  const innerH = Math.max(60, height - MARGIN.top - MARGIN.bottom);

  const allX = rendered.flat().map((p) => p.x);
  const allY = rendered.flat().map((p) => p.y);
  const xDomain = extent(allX.length ? allX : [0, 1]);
  const rawY = extent(allY.length ? allY : [0, 1]);
  // A little headroom so the line never grazes the frame.
  const pad = (rawY[1] - rawY[0]) * 0.12 || 1;
  const yDomain: [number, number] = zeroBaseline
    ? [0, rawY[1] + pad]
    : [rawY[0] - pad, rawY[1] + pad];

  const sx = useMemo(
    () => linearScale(xDomain, [MARGIN.left, MARGIN.left + innerW]),
    [xDomain, innerW],
  );
  const sy = useMemo(
    () => linearScale(yDomain, [MARGIN.top + innerH, MARGIN.top]),
    [yDomain, innerH],
  );

  const yTicks = useMemo(() => ticks(yDomain, 4), [yDomain]);
  const xTicks = useMemo(() => {
    const count = innerW < 380 ? 3 : 5;
    const step = Math.max(1, Math.floor((RESOLUTION - 1) / (count - 1)));
    const out: number[] = [];
    for (let i = 0; i < RESOLUTION; i += step) out.push(i);
    if (out[out.length - 1] !== RESOLUTION - 1) out.push(RESOLUTION - 1);
    return out;
  }, [innerW]);

  const onPointerMove = useCallback(
    (event: React.PointerEvent<SVGSVGElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      const px = event.clientX - rect.left;
      const ratio = (px - MARGIN.left) / (innerW || 1);
      const index = Math.round(ratio * (RESOLUTION - 1));
      setHoverIndex(index >= 0 && index < RESOLUTION ? index : null);
    },
    [innerW],
  );

  // Keyboard access to the same readings the crosshair gives a mouse.
  const onKeyDown = useCallback((event: React.KeyboardEvent<SVGSVGElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      setHoverIndex((current) => {
        const base = current ?? Math.floor(RESOLUTION / 2);
        const next = base + (event.key === 'ArrowRight' ? 1 : -1);
        return Math.min(RESOLUTION - 1, Math.max(0, next));
      });
    } else if (event.key === 'Escape') {
      setHoverIndex(null);
    }
  }, []);

  const hoverX = hoverIndex !== null ? rendered[0]?.[hoverIndex]?.x : undefined;
  const baseline = MARGIN.top + innerH;

  return (
    <figure className={cn('m-0 flex flex-col gap-2', className)}>
      <div ref={wrapRef} className="relative w-full" style={{ height }}>
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={summary}
          tabIndex={0}
          onPointerMove={onPointerMove}
          onPointerLeave={() => setHoverIndex(null)}
          onKeyDown={onKeyDown}
          className="touch-pan-y overflow-visible outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <defs>
            {series.map((s, i) => (
              <linearGradient
                key={s.id}
                id={`${gradientId}-${i}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={s.color} stopOpacity="0.22" />
                <stop offset="100%" stopColor={s.color} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>

          {/* Horizontal rules only. Vertical gridlines fight the crosshair,
              which is the thing the officer is actually reading. */}
          {yTicks.map((t) => (
            <g key={t}>
              <line
                x1={MARGIN.left}
                x2={MARGIN.left + innerW}
                y1={sy(t)}
                y2={sy(t)}
                stroke="var(--border)"
                strokeWidth={1}
              />
              <text
                x={MARGIN.left - 8}
                y={sy(t)}
                textAnchor="end"
                dominantBaseline="middle"
                className="fill-[var(--text-faint)] font-mono text-[10px]"
              >
                {formatY(t)}
              </text>
            </g>
          ))}

          {xTicks.map((i) => {
            const point = rendered[0]?.[i];
            if (!point) return null;
            return (
              <text
                key={i}
                x={sx(point.x)}
                y={baseline + 16}
                textAnchor={i === 0 ? 'start' : i === RESOLUTION - 1 ? 'end' : 'middle'}
                className="fill-[var(--text-faint)] font-mono text-[10px]"
              >
                {formatX(point.x)}
              </text>
            );
          })}

          {/* Areas beneath lines, so overlapping series stay readable. */}
          {rendered.map((points, i) => {
            const s = series[i];
            if (!s || points.length === 0) return null;
            return (
              <path
                key={`area-${s.id}`}
                d={areaPath(points, sx, sy, baseline)}
                fill={`url(#${gradientId}-${i})`}
              />
            );
          })}

          {rendered.map((points, i) => {
            const s = series[i];
            if (!s || points.length === 0) return null;
            return (
              <path
                key={`line-${s.id}`}
                d={monotonePath(points, sx, sy)}
                fill="none"
                stroke={s.color}
                strokeWidth={2}
                strokeDasharray={s.dash}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}

          {/* The leading edge of a live series. Only the newest point pulses. */}
          {live && rendered[0] && rendered[0].length > 0
            ? (() => {
                const last = rendered[0][rendered[0].length - 1]!;
                const s = series[0];
                if (!s) return null;
                return (
                  <g>
                    <circle
                      cx={sx(last.x)}
                      cy={sy(last.y)}
                      r={4}
                      fill={s.color}
                      className={reduced ? undefined : 'animate-ping-soft'}
                      style={{ transformOrigin: `${sx(last.x)}px ${sy(last.y)}px` }}
                    />
                    <circle cx={sx(last.x)} cy={sy(last.y)} r={3.5} fill={s.color} />
                  </g>
                );
              })()
            : null}

          {/* Crosshair */}
          {hoverIndex !== null && hoverX !== undefined ? (
            <g pointerEvents="none">
              <line
                x1={sx(hoverX)}
                x2={sx(hoverX)}
                y1={MARGIN.top}
                y2={baseline}
                stroke="var(--border-stronger)"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              {rendered.map((points, i) => {
                const point = points[hoverIndex];
                const s = series[i];
                if (!point || !s) return null;
                return (
                  <circle
                    key={`dot-${s.id}`}
                    cx={sx(point.x)}
                    cy={sy(point.y)}
                    r={4}
                    fill="var(--surface)"
                    stroke={s.color}
                    strokeWidth={2}
                  />
                );
              })}
            </g>
          ) : null}
        </svg>

        {hoverIndex !== null && hoverX !== undefined ? (
          <Tooltip
            x={sx(hoverX)}
            width={width}
            header={formatX(hoverX)}
            rows={series.map((s, i) => ({
              label: s.label,
              color: s.color,
              value: (() => {
                const point = rendered[i]?.[hoverIndex];
                if (!point) return '—';
                return s.format ? s.format(point.y) : `${formatY(point.y)}${s.unit ?? ''}`;
              })(),
            }))}
          />
        ) : null}
      </div>

      {/* Legend. Each series carries its own dash pattern, so the legend is
          readable in monochrome and for a colour-blind officer. */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {series.map((s) => (
          <span key={s.id} className="inline-flex items-center gap-1.5 text-caption text-text-muted">
            <svg width="18" height="8" aria-hidden className="shrink-0">
              <line
                x1="0"
                y1="4"
                x2="18"
                y2="4"
                stroke={s.color}
                strokeWidth={2}
                strokeDasharray={s.dash}
                strokeLinecap="round"
              />
            </svg>
            {s.label}
          </span>
        ))}
        <button
          type="button"
          onClick={() => setShowTable((v) => !v)}
          aria-expanded={showTable}
          className="ml-auto rounded text-caption text-text-faint underline-offset-2 transition-colors duration-fast hover:text-text-secondary hover:underline"
        >
          {showTable ? 'Hide data table' : 'View as data table'}
        </button>
      </div>

      <figcaption className="sr-only">{summary}</figcaption>

      {showTable ? (
        <div className="max-h-64 overflow-auto rounded-sm border border-line">
          <table className="w-full border-collapse text-small">
            <caption className="sr-only">{summary}</caption>
            <thead className="sticky top-0 bg-surface-2">
              <tr>
                <th scope="col" className="px-3 py-1.5 text-left text-caption uppercase tracking-wider text-text-faint">
                  {yLabel ?? 'Point'}
                </th>
                {series.map((s) => (
                  <th
                    key={s.id}
                    scope="col"
                    className="px-3 py-1.5 text-right text-caption uppercase tracking-wider text-text-faint"
                  >
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rendered[0]?.map((point, i) => (
                <tr key={i} className="border-t border-line">
                  <td className="px-3 py-1 font-mono text-caption text-text-muted">
                    {formatX(point.x)}
                  </td>
                  {series.map((s, si) => {
                    const p = rendered[si]?.[i];
                    return (
                      <td key={s.id} className="tabular px-3 py-1 text-right font-mono text-caption">
                        {p ? (s.format ? s.format(p.y) : formatY(p.y)) : '—'}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </figure>
  );
}

function Tooltip({
  x,
  width,
  header,
  rows,
}: {
  x: number;
  width: number;
  header: string;
  rows: Array<{ label: string; color: string; value: string }>;
}) {
  // Flip before the tooltip can leave the chart.
  const flip = x > width - 180;
  return (
    <div
      role="presentation"
      className="pointer-events-none absolute top-2 z-10 w-[168px] rounded-sm border border-line-strong bg-surface-elevated/95 p-2 shadow-lg backdrop-blur-sm"
      style={{ left: flip ? x - 176 : x + 12 }}
    >
      <p className="mb-1 font-mono text-caption text-text-faint">{header}</p>
      <dl className="space-y-0.5">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-2">
            <dt className="flex min-w-0 items-center gap-1.5 text-caption text-text-muted">
              <span
                aria-hidden
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ background: row.color }}
              />
              <span className="truncate">{row.label}</span>
            </dt>
            <dd className="tabular shrink-0 font-mono text-small font-medium text-text-primary">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * Interpolates from whatever is currently drawn to the new dataset.
 *
 * Holding the previous frame in a ref rather than state is what lets an
 * interrupted transition resume from where it actually is, instead of
 * snapping back to the start.
 */
function useMorph(target: Point[][], reduced: boolean): Point[][] {
  const [frame, setFrame] = useState<Point[][]>(target);
  const currentRef = useRef<Point[][]>(target);
  const rafRef = useRef(0);

  useEffect(() => {
    if (reduced) {
      currentRef.current = target;
      setFrame(target);
      return;
    }

    const from = currentRef.current;
    const sameShape =
      from.length === target.length &&
      from.every((s, i) => s.length === (target[i]?.length ?? -1));

    if (!sameShape) {
      currentRef.current = target;
      setFrame(target);
      return;
    }

    const start = performance.now();
    const DURATION = 420;

    const tick = (now: number): void => {
      const t = Math.min(1, (now - start) / DURATION);
      const eased = easeOut(t);
      const next = target.map((points, i) => lerpPoints(from[i] ?? points, points, eased));
      currentRef.current = next;
      setFrame(next);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, reduced]);

  return frame;
}
