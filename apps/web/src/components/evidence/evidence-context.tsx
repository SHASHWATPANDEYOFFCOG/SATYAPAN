'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

/**
 * Every number in this application is a door.
 *
 * This context is that door's hinge: any component, anywhere, can ask for the
 * evidence behind a value, and the drawer opens over the current page without
 * losing its state. Making this global is deliberate — if opening evidence
 * required a screen to thread props down to every figure it renders, screens
 * would quietly start rendering figures without them.
 */

export interface EvidenceTarget {
  tenderId: string;
  bidderId: string;
  /** Focus a particular assertion when the drawer opens. */
  assertionId?: string;
  /** Focus a particular fact — used when a metric maps to a single fact. */
  factId?: string;
  /** Open directly on a document page, for a forensic finding. */
  docId?: string;
}

interface EvidenceValue {
  target: EvidenceTarget | null;
  open: (target: EvidenceTarget) => void;
  close: () => void;
}

const EvidenceContext = createContext<EvidenceValue | null>(null);

export function EvidenceProvider({ children }: { children: ReactNode }): JSX.Element {
  const [target, setTarget] = useState<EvidenceTarget | null>(null);

  const open = useCallback((next: EvidenceTarget) => setTarget(next), []);
  const close = useCallback(() => setTarget(null), []);

  const value = useMemo<EvidenceValue>(() => ({ target, open, close }), [target, open, close]);

  return <EvidenceContext.Provider value={value}>{children}</EvidenceContext.Provider>;
}

export function useEvidence(): EvidenceValue {
  const ctx = useContext(EvidenceContext);
  if (!ctx) throw new Error('useEvidence must be used inside EvidenceProvider');
  return ctx;
}
