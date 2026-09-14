'use client';

import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from '@/i18n';
import { TooltipProvider } from '@/components/ui/tooltip';
import { EvidenceProvider } from '@/components/evidence/evidence-context';
import { ToastProvider } from '@/components/ui/toast';
import { CommandPaletteProvider } from '@/components/command/command-palette';

export function Providers({ children }: { children: ReactNode }) {
  // Created inside the component so each browser session owns its own cache
  // rather than sharing one across a module-level singleton.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // A verification is evaluated as of a fixed instant, so it does not
            // go stale while an officer reads it. Refetching under their cursor
            // would change the very thing being decided.
            staleTime: 60_000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <TooltipProvider>
          <ToastProvider>
            <EvidenceProvider>
              <CommandPaletteProvider>{children}</CommandPaletteProvider>
            </EvidenceProvider>
          </ToastProvider>
        </TooltipProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}
