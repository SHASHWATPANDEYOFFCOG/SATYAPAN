import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from '@/i18n';
import { TooltipProvider } from '@/components/ui/tooltip';
import { EvidenceProvider } from '@/components/evidence/evidence-context';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Verification data is evaluated as of a fixed instant, so it does not
      // go stale while an officer reads it. Refetching under their cursor
      // would be worse than useless — it would change the thing being decided.
      staleTime: 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export function Providers({ children }: { children: ReactNode }): JSX.Element {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <TooltipProvider>
          <EvidenceProvider>{children}</EvidenceProvider>
        </TooltipProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}
