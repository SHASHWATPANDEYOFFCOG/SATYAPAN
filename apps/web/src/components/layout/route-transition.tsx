'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useReducedMotion } from '@/hooks/useMediaQuery';

/**
 * Route transitions that feel instant.
 *
 * 200ms of opacity and a 6px lift — enough to say "this is a new page",
 * nowhere near enough to make an officer moving through forty bidders wait for
 * an animation. Anything cinematic here would be a tax charged on every click.
 */
export function RouteTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const [stage, setStage] = useState<'in' | 'entering'>('in');
  const previous = useRef(pathname);

  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    if (reduced) return;
    setStage('entering');
    const id = window.setTimeout(() => setStage('in'), 20);
    return () => window.clearTimeout(id);
  }, [pathname, reduced]);

  if (reduced) return <>{children}</>;

  return (
    <div
      style={{
        opacity: stage === 'in' ? 1 : 0,
        transform: stage === 'in' ? 'translateY(0)' : 'translateY(6px)',
        transition: 'opacity 220ms cubic-bezier(0.16,1,0.3,1), transform 220ms cubic-bezier(0.16,1,0.3,1)',
      }}
    >
      {children}
    </div>
  );
}
