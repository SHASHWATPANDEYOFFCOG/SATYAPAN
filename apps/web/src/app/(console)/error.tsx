'use client';

import { useEffect } from 'react';
import { ErrorState } from '@/components/ui/states';

/**
 * Route-level error boundary.
 *
 * It never shows a stack trace. A government tool that leaks an internal frame
 * to an officer has told them nothing useful and told an attacker something.
 */
export default function ConsoleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // In production this is where the error goes to the collector, redacted.
    console.error('Console route error:', error.digest ?? error.message);
  }, [error]);

  return (
    <div className="py-10">
      <ErrorState
        error={error}
        onRetry={reset}
        title="This page could not be loaded"
      />
    </div>
  );
}
