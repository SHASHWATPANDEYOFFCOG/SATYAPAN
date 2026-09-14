import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/app-shell';

/**
 * Every console route shares the shell. The landing page deliberately does
 * not: it is a public, unauthenticated surface with its own composition, and
 * wrapping it in an officer's workbench chrome would misrepresent what it is.
 */
export default function ConsoleLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
