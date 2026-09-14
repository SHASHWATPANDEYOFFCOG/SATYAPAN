import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * The content surface. Deliberately not glass: backdrop blur is reserved for
 * floating surfaces (nav, palette, drawers). A wall of frosted cards is the
 * fastest way to make a serious tool look generated.
 */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>): JSX.Element {
  return (
    <div
      className={cn('rounded-lg border border-line bg-surface shadow-card', className)}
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
}): JSX.Element {
  return (
    <div className={cn('flex items-start justify-between gap-4 px-4 py-3', className)}>
      <div className="min-w-0">
        <h2 className="text-h3 text-text-primary">{title}</h2>
        {subtitle ? <p className="mt-0.5 text-small text-text-muted">{subtitle}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function CardBody({ className, ...props }: HTMLAttributes<HTMLDivElement>): JSX.Element {
  return <div className={cn('px-4 pb-4', className)} {...props} />;
}

/** A hairline that reads as structure rather than decoration. */
export function Divider({ className }: { className?: string }): JSX.Element {
  return <hr className={cn('border-0 border-t border-line', className)} />;
}
