import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TendersPage } from '@/components/pages/tenders';
import { SkeletonRows } from '@/components/ui/states';

export const metadata: Metadata = {
  title: 'Tenders',
  description: 'Every tender you can evaluate, with what is still outstanding on each.',
};

export default function Page() {
  // useSearchParams needs a Suspense boundary when the page is prerendered.
  return (
    <Suspense fallback={<SkeletonRows rows={8} />}>
      <TendersPage />
    </Suspense>
  );
}
