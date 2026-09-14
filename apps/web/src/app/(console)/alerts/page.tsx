import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AlertsPage } from '@/components/pages/alerts';
import { SkeletonRows } from '@/components/ui/states';

export const metadata: Metadata = {
  title: 'Alerts & exceptions',
  description: 'Exceptions and escalations awaiting response.',
};

export default function Page() {
  return (
    <Suspense fallback={<SkeletonRows rows={6} />}>
      <AlertsPage />
    </Suspense>
  );
}
