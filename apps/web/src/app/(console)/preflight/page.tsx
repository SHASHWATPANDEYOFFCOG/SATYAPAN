import type { Metadata } from 'next';
import { PreflightPage } from '@/components/pages/preflight';

export const metadata: Metadata = {
  title: 'Bidder pre-flight',
  description: 'Check your own compliance before you bid.',
};

export default function Page() {
  return <PreflightPage />;
}
