import type { Metadata } from 'next';
import { RuleStudioPage } from '@/components/pages/rule-studio';

export const metadata: Metadata = {
  title: 'Rule Studio',
  description: 'Versioned, effective-dated eligibility rules.',
};

export default function Page() {
  return <RuleStudioPage />;
}
