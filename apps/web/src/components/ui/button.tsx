'use client';

import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'outline';
type Size = 'sm' | 'md' | 'lg' | 'icon';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-accent text-accent-fg hover:bg-accent-hover shadow-card',
  secondary: 'bg-surface-2 text-text-primary hover:bg-surface-2/70 border border-line',
  ghost: 'text-text-secondary hover:bg-surface-2 hover:text-text-primary',
  destructive: 'bg-danger text-white hover:opacity-90',
  outline: 'border border-line-strong text-text-primary hover:bg-surface-2',
};

const SIZES: Record<Size, string> = {
  sm: 'h-8 px-3 text-small gap-1',
  md: 'h-10 px-4 text-small gap-2',
  lg: 'h-12 px-6 text-body gap-2',
  icon: 'h-9 w-9 justify-center',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'secondary', size = 'md', loading = false, disabled, children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled ?? loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center rounded-sm font-medium transition-colors duration-fast',
        'disabled:pointer-events-none disabled:opacity-50',
        // A real pressed state: the control should feel like it took the press.
        'active:translate-y-[0.5px]',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  );
});
