'use client';

import { useCallback, useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

const KEY = 'satyapan.theme';

/**
 * Theme state.
 *
 * The document attribute is already correct before React mounts — the
 * bootstrap script in the root layout sets it — so this hook's job is only to
 * read that decision back and to own subsequent changes. Starting from the DOM
 * rather than from `window.matchMedia` is what keeps server and client render
 * identical.
 */
function readTheme(): Theme {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}

export function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute('data-theme', theme);
}

export function useTheme(): { theme: Theme; setTheme: (t: Theme) => void; toggle: () => void } {
  const [theme, setThemeState] = useState<Theme>('dark');

  // Sync from the attribute the bootstrap script already set.
  useEffect(() => setThemeState(readTheme()), []);

  const setTheme = useCallback((next: Theme) => {
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // A locked-down browser profile must not break the toggle.
    }
    applyTheme(next);
    setThemeState(next);
  }, []);

  const toggle = useCallback(() => {
    setThemeState((current) => {
      const next: Theme = current === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(KEY, next);
      } catch {
        /* ignore */
      }
      applyTheme(next);
      return next;
    });
  }, []);

  // Follow the system only while the officer has not made an explicit choice.
  useEffect(() => {
    let hasChoice = false;
    try {
      hasChoice = Boolean(localStorage.getItem(KEY));
    } catch {
      /* ignore */
    }
    if (hasChoice) return;

    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = (): void => {
      const next: Theme = mq.matches ? 'light' : 'dark';
      applyTheme(next);
      setThemeState(next);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return { theme, setTheme, toggle };
}
