import type { Metadata } from 'next';
import { StatusPage } from '@/components/pages/status';

export const metadata: Metadata = {
  title: 'Status',
  description: 'Platform availability and incident history.',
};

export default function Page() {
  return <StatusPage />;
}
