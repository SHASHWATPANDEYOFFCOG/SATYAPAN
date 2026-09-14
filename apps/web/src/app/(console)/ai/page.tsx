import type { Metadata } from 'next';
import { AssistantPage } from '@/components/pages/assistant';

export const metadata: Metadata = {
  title: 'Assistant',
  description: 'Ask about a tender. Every answer carries its citations.',
};

export default function Page() {
  return <AssistantPage />;
}
