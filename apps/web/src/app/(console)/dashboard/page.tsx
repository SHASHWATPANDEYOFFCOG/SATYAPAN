import type { Metadata } from 'next';
import { DashboardPage } from '@/components/pages/dashboard';

export const metadata: Metadata = {
  title: 'Dashboard',
  description: 'Situational awareness across every tender you are evaluating.',
};

export default function Page() {
  return <DashboardPage />;
}
