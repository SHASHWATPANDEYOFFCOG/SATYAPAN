import type { Metadata } from 'next';
import { AuditPage } from '@/components/pages/audit';

export const metadata: Metadata = {
  title: 'Audit trail',
  description: 'Verify the hash chain and replay a sealed decision.',
};

export default function Page() {
  return <AuditPage />;
}
