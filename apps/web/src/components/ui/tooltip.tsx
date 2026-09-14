'use client';

import * as RadixTooltip from '@radix-ui/react-tooltip';
import type { ReactNode } from 'react';

export function TooltipProvider({ children }: { children: ReactNode }): JSX.Element {
  return (
    <RadixTooltip.Provider delayDuration={200} skipDelayDuration={300}>
      {children}
    </RadixTooltip.Provider>
  );
}

/**
 * Tooltips explain unfamiliar icons, shortcuts and chart detail. They never
 * carry information the officer needs in order to complete a task — anything
 * load-bearing is on the surface where it can be read, printed and screen-read.
 */
export function Tooltip({
  content,
  children,
  side = 'top',
}: {
  content: ReactNode;
  children: ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
}): JSX.Element {
  return (
    <RadixTooltip.Root>
      <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
      <RadixTooltip.Portal>
        <RadixTooltip.Content
          side={side}
          sideOffset={6}
          className="z-50 max-w-xs rounded-sm border border-line-strong bg-surface-elevated px-3 py-2 text-small text-text-secondary shadow-overlay"
        >
          {content}
          <RadixTooltip.Arrow className="fill-[var(--surface-elevated)]" />
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    </RadixTooltip.Root>
  );
}
