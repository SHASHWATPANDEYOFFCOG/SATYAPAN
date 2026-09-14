import type { Metadata } from 'next';
import { HelpPage } from '@/components/pages/help';

export const metadata: Metadata = {
  title: 'Help',
  description: 'How verification works, and how to defend a decision.',
};

export default function Page() {
  return <HelpPage />;
}
