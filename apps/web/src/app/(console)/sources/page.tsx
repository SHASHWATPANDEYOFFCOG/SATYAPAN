import type { Metadata } from 'next';
import { SourcesPage } from '@/components/pages/sources';

export const metadata: Metadata = {
  title: 'Sources',
  description: 'Integration health, breaker state and rung distribution.',
};

export default function Page() {
  return <SourcesPage />;
}
