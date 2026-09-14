'use client';

import type { HTMLAttributes, ReactNode } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useCardGlow } from '@/components/visuals/ambient-field';
import { AnimatedNumber, Sparkline } from '@/components/charts/micro';

/**
 * The surface system.
 *
 * Cards are opaque, bordered and lightly shadowed — not glass. Depth comes
 * from surface contrast and a hairline, which is what makes a dense console
 * readable for an hour at a time.
 */

export function Card({
  className,
  glow = false,
  ...props
}: HTMLAttributes<HTMLDivElement> & { glow?: boolean }) {
  const glowProps = useCardGlow();
  return (
    <div
      className={cn(
        'rounded-lg border border-line bg-surface shadow-card',
        glow && 'card-glow',
        className,
      )}
      {...(glow ? glowProps : {})}
      {...props}
    />
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-start justify-between gap-4 px-4 pt-3', className)}>
      <div className="min-w-0">
        <h2 className="text-h3 text-text-primary">{title}</h2>
        {subtitle ? <p className="mt-0.5 text-small text-text-muted">{subtitle}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function CardBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-4', className)} {...props} />;
}

export function Divider({ className }: { className?: string }) {
  return <hr className={cn('border-0 border-t border-line', className)} />;
}

/**
 * A KPI tile.
 *
 * The delta carries direction AND an arrow AND a word — "up", "down" — because
 * green-with-a-triangle is not enough on a printed page. `intent` exists
 * because a rising number is not always good: rising exception counts are bad,
 * rising coverage is good, and the component should not have to guess.
 */
export function MetricCard({
  label,
  value,
  decimals = 0,
  prefix,
  suffix,
  delta,
  deltaIntent = 'higher-is-better',
  caption,
  spark,
  sparkColor,
  onOpen,
  openLabel = 'Open evidence',
  className,
}: {
  label: string;
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  /** Percentage-point or absolute change over the comparison window. */
  delta?: number;
  deltaIntent?: 'higher-is-better' | 'lower-is-better' | 'neutral';
  caption?: string;
  spark?: number[];
  sparkColor?: string;
  /** Every number is a door: provide this wherever evidence exists. */
  onOpen?: () => void;
  openLabel?: string;
  className?: string;
}) {
  const good =
    delta === undefined || deltaIntent === 'neutral'
      ? null
      : deltaIntent === 'higher-is-better'
        ? delta >= 0
        : delta <= 0;

  const DeltaIcon = delta === undefined ? null : delta >= 0 ? ArrowUpRight : ArrowDownRight;

  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-caption uppercase tracking-wider text-text-faint">{label}</p>
        {onOpen ? (
          <ArrowRight
            aria-hidden
            className="h-3.5 w-3.5 shrink-0 text-text-faint transition-transform duration-fast group-hover:translate-x-0.5 group-hover:text-accent"
          />
        ) : null}
      </div>

      <div className="mt-1.5 flex items-baseline gap-2">
        <AnimatedNumber
          value={value}
          decimals={decimals}
          prefix={prefix}
          suffix={suffix}
          className="text-h1 font-semibold leading-none text-text-primary"
        />
        {delta !== undefined && DeltaIcon ? (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 text-caption font-medium',
              good === null ? 'text-text-muted' : good ? 'text-success' : 'text-danger',
            )}
          >
            <DeltaIcon aria-hidden className="h-3 w-3" />
            <span className="tabular">{Math.abs(delta).toFixed(1)}</span>
            <span className="sr-only">{delta >= 0 ? 'up' : 'down'} on the previous period</span>
          </span>
        ) : null}
      </div>

      {caption ? <p className="mt-1 text-caption text-text-muted">{caption}</p> : null}

      {spark && spark.length > 1 ? (
        <div className="mt-2">
          <Sparkline
            points={spark}
            color={sparkColor ?? 'var(--accent)'}
            width={132}
            height={30}
            label={`${label} trend`}
          />
        </div>
      ) : null}
    </>
  );

  if (!onOpen) {
    return (
      <Card className={cn('p-4', className)}>
        {body}
      </Card>
    );
  }

  return (
    <Card glow className={cn('group transition-colors duration-fast hover:border-line-strong', className)}>
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${openLabel}: ${label}`}
        className="w-full rounded-lg p-4 text-left"
      >
        {body}
      </button>
    </Card>
  );
}

/** A chart container with a consistent header, so charts never float loose. */
export function ChartCard({
  title,
  subtitle,
  action,
  children,
  className,
  footer,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  footer?: ReactNode;
}) {
  return (
    <Card className={cn('flex flex-col', className)}>
      <CardHeader title={title} subtitle={subtitle} action={action} />
      <div className="flex-1 p-4 pt-3">{children}</div>
      {footer ? (
        <>
          <Divider />
          <div className="px-4 py-2.5">{footer}</div>
        </>
      ) : null}
    </Card>
  );
}

/**
 * Section heading used across console pages. Keeps every page's rhythm
 * identical even though their compositions differ.
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('flex flex-wrap items-end justify-between gap-4', className)}>
      <div className="min-w-0 max-w-2xl">
        {eyebrow ? (
          <p className="font-mono text-caption uppercase tracking-[0.16em] text-accent">{eyebrow}</p>
        ) : null}
        <h1 className="mt-1 text-h1 text-text-primary">{title}</h1>
        {description ? <p className="mt-1.5 text-body text-text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
