'use client';

import type { ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';

/**
 * A contextual detail surface.
 *
 * Side panel on desktop, bottom sheet on mobile — and in both cases the page
 * behind it keeps its state, which is the entire reason to use a drawer rather
 * than navigate. An officer who filtered to "Source: EPFO, Status: degraded",
 * opened a record and pressed back should find their filters intact.
 *
 * Radix gives the parts that are easy to get wrong by hand: focus trapping,
 * Escape, scroll locking and the aria wiring.
 */
export function Drawer({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  width = 'md',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: 'md' | 'lg';
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/50 animate-fade-in" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn(
            'fixed z-[60] flex flex-col border-line-strong bg-surface shadow-lg outline-none',
            // Mobile: a sheet that rises from the bottom.
            'inset-x-0 bottom-0 max-h-[88vh] rounded-t-xl border-t animate-fade-up',
            // Desktop: a side panel.
            'sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:rounded-none sm:border-l sm:border-t-0 sm:animate-slide-in-right',
            width === 'lg' ? 'sm:w-[min(720px,92vw)]' : 'sm:w-[min(520px,92vw)]',
          )}
        >
          <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
            <div className="min-w-0">
              <Dialog.Title className="text-h3 text-text-primary">{title}</Dialog.Title>
              {description ? (
                <div className="mt-0.5 text-small text-text-muted">{description}</div>
              ) : null}
            </div>
            <Dialog.Close
              className="shrink-0 rounded-sm p-2 text-text-muted transition-colors duration-fast hover:bg-surface-2 hover:text-text-primary"
              aria-label="Close panel"
            >
              <X aria-hidden className="h-4 w-4" />
            </Dialog.Close>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>

          {footer ? (
            <div className="border-t border-line bg-surface-2/60 px-4 py-3">{footer}</div>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
