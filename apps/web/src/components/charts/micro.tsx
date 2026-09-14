'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { useReducedMotion } from '@/hooks/useMediaQuery';
import { easeOut, extent, linearScale, monotonePath, type Point } from './primitives';

/**
 * Small visualisations that sit inside cards and tables.
 *
 * The rule they all follow: a number that changes should visibly change, and a
 * number that has not changed should sit still. Continuously animating a static
 * figure is noise dressed as liveliness.
 */

export function AnimatedNumber({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  className,
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const fromRef = useRef(value);
  const rafRef = useRef(0);

  useEffect(() => {
    if (reduced || fromRef.current === value) {
      fromRef.current = value;
      setDisplay(value);
      return;
    }
    const from = fromRef.current;
    const start = performance.now();
    const DURATION = 520;

    const tick = (now: number): void => {
      const t = Math.min(1, (now - start) / DURATION);
      const next = from + (value - from) * easeOut(t);
      setDisplay(next);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        fromRef.current = value;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value, reduced]);

  return (
    <span className={cn('tabular', className)}>
      {prefix}
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}

/** A trend at a glance. Deliberately axis-free: it answers shape, not value. */
export function Sparkline({
  points,
  color = 'var(--accent)',
  width = 96,
  height = 28,
  className,
  label,
}: {
  points: number[];
  color?: string;
  width?: number;
  height?: number;
  className?: string;
  /** Required: a sparkline with no accessible name is decoration. */
  label: string;
}) {
  if (points.length < 2) return null;

  const data: Point[] = points.map((y, x) => ({ x, y }));
  const sx = linearScale([0, points.length - 1], [1, width - 1]);
  const domain = extent(points);
  const pad = (domain[1] - domain[0]) * 0.15 || 1;
  const sy = linearScale([domain[0] - pad, domain[1] + pad], [height - 2, 2]);
  const last = data[data.length - 1]!;

  return (
    <svg
      width={width}
      height={height}
      role="img"
      aria-label={label}
      className={cn('overflow-visible', className)}
    >
      <path
        d={monotonePath(data, sx, sy)}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <circle cx={sx(last.x)} cy={sy(last.y)} r={2} fill={color} />
    </svg>
  );
}

/**
 * A horizontal distribution. Used wherever the question is "which category is
 * largest" — a bar chart answers that far better than a pie, and it keeps the
 * category labels readable at any width.
 */
export function BarDistribution({
  rows,
  formatValue = (v) => v.toFixed(0),
  className,
  label,
}: {
  rows: Array<{ id: string; label: string; value: number; color?: string; note?: string }>;
  formatValue?: (value: number) => string;
  className?: string;
  label: string;
}) {
  const max = Math.max(...rows.map((r) => r.value), 1);

  return (
    <div className={cn('space-y-2', className)} role="group" aria-label={label}>
      {rows.map((row) => (
        <div key={row.id} className="space-y-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="min-w-0 truncate text-small text-text-secondary">{row.label}</span>
            <span className="tabular shrink-0 font-mono text-small text-text-primary">
              {formatValue(row.value)}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full transition-[width] duration-emphasis ease-enter"
              style={{
                width: `${(row.value / max) * 100}%`,
                background: row.color ?? 'var(--accent)',
              }}
            />
          </div>
          {row.note ? <p className="text-caption text-text-faint">{row.note}</p> : null}
        </div>
      ))}
    </div>
  );
}

/**
 * A radial gauge for a single bounded value — coverage, uptime, confidence.
 * Always rendered with its number in the middle: the arc is the shape of the
 * answer, the digits are the answer.
 */
export function RadialGauge({
  value,
  max = 100,
  size = 116,
  label,
  sublabel,
  color = 'var(--accent)',
  className,
}: {
  value: number;
  max?: number;
  size?: number;
  label: string;
  sublabel?: string;
  color?: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.max(0, Math.min(1, value / max));

  return (
    <div className={cn('relative inline-flex items-center justify-center', className)}>
      <svg
        width={size}
        height={size}
        role="img"
        aria-label={`${label}: ${value.toFixed(1)} of ${max}`}
        className="-rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--surface-2)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - ratio)}
          style={{
            transition: reduced ? undefined : 'stroke-dashoffset 620ms cubic-bezier(0.16,1,0.3,1)',
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <AnimatedNumber
          value={value}
          decimals={1}
          className="text-h2 font-semibold text-text-primary"
        />
        {sublabel ? (
          <span className="text-caption uppercase tracking-wider text-text-faint">{sublabel}</span>
        ) : null}
      </div>
    </div>
  );
}
