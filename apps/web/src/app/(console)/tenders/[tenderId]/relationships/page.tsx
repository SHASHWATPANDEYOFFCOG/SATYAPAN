import type { Metadata } from 'next';
import { RelationshipsPage } from '@/components/pages/relationships';
import { buildTenders } from '@/data/universe';

export const metadata: Metadata = {
  title: 'Relationship explorer',
  description: 'Shared attributes between bidders, opened from an escalation and recorded.',
};

export function generateStaticParams() {
  return buildTenders().map((tender) => ({ tenderId: tender.tender_id }));
}

export default async function Page({ params }: { params: Promise<{ tenderId: string }> }) {
  const { tenderId } = await params;
  return <RelationshipsPage tenderId={tenderId} />;
}
