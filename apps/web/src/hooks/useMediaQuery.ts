'use client';

import { useEffect, useState } from 'react';

/**
 * SSR-safe media query.
 *
 * It deliberately starts `false` on the server and on the first client render,
 * then syncs in an effect. Reading `window` in the state initialiser would
 * prerender fine in dev and explode at build time — and, worse, would produce
 * a hydration mismatch on any machine whose preference differs from the
 * build machine's.
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(query);
    setMatches(mq.matches);
    const onChange = (event: MediaQueryListEvent): void => setMatches(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);

  return matches;
}

/** Motion that communicates state is kept; motion that decorates is dropped. */
export function useReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)');
}

export function useIsDesktop(): boolean {
  return useMediaQuery('(min-width: 1024px)');
}

/** True only after the first client render — for anything that must not SSR. */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
