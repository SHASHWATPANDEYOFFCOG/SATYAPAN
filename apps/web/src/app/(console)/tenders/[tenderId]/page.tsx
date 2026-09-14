import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CommandCenterPage } from '@/components/pages/command-center';
import { SkeletonRows } from '@/components/ui/states';
import { buildTenders } from '@/data/universe';

export const metadata: Metadata = {
  title: 'Compliance Command Center',
  description: 'The officer’s work queue for one tender, ranked by decision impact.',
};

/**
 * Static export needs to know which tenders exist at build time. In a live
 * deployment this is served dynamically; the seeded universe is the source of
 * truth for the demo build.
 */
export function generateStaticParams() {
  return buildTenders().map((tender) => ({ tenderId: tender.tender_id }));
}

export default async function Page({ params }: { params: Promise<{ tenderId: string }> }) {
  const { tenderId } = await params;
  return (
    <Suspense fallback={<SkeletonRows rows={6} />}>
      <CommandCenterPage tenderId={tenderId} />
    </Suspense>
  );
}
