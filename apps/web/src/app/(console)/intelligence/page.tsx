import type { Metadata } from 'next';
import { IntelligencePage } from '@/components/pages/intelligence';

export const metadata: Metadata = {
  title: 'Intelligence',
  description: 'Risk families, forensic detectors, collusion screens and the model registry.',
};

export default function Page() {
  return <IntelligencePage />;
}
