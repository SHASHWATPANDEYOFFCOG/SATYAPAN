'use client';

import { useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { useReducedMotion } from '@/hooks/useMediaQuery';

/**
 * A primary CTA that drifts a few pixels toward the cursor.
 *
 * Capped at 5px and desktop-only. The point is a hint of physical response on
 * the two buttons that matter, not a page where everything squirms — and the
 * transform is on a wrapper so the link's own hit area never moves out from
 * under a pointer that is already on it.
 */
export function MagneticLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  const onMove = (event: React.PointerEvent<HTMLSpanElement>): void => {
    if (reduced) return;
    if (!window.matchMedia('(min-width: 1024px) and (pointer: fine)').matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const MAX = 5;
    el.style.transform = `translate3d(${Math.max(-MAX, Math.min(MAX, dx * 0.22))}px, ${Math.max(-MAX, Math.min(MAX, dy * 0.3))}px, 0)`;
  };

  const reset = (): void => {
    const el = ref.current;
    if (el) el.style.transform = 'translate3d(0,0,0)';
  };

  return (
    <span
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={reset}
      className="inline-block will-change-transform"
      style={{ transition: 'transform 320ms cubic-bezier(0.16,1,0.3,1)' }}
    >
      <Link href={href} className={className}>
        {children}
      </Link>
    </span>
  );
}
