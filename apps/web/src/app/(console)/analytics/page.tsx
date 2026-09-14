import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AnalyticsPage } from '@/components/pages/analytics';
import { SkeletonRows } from '@/components/ui/states';

export const metadata: Metadata = {
  title: 'Analytics',
  description: 'Cycle time, coverage, exceptions and fairness monitoring.',
};

export default function Page() {
  return (
    <Suspense fallback={<SkeletonRows rows={6} />}>
      <AnalyticsPage />
    </Suspense>
  );
}
