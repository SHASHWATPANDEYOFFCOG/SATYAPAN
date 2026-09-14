import type { Metadata } from 'next';
import { ReportsPage } from '@/components/pages/reports';

export const metadata: Metadata = {
  title: 'Reports',
  description: 'Document-shaped output and the Audit Defence Pack.',
};

export default function Page() {
  return <ReportsPage />;
}
