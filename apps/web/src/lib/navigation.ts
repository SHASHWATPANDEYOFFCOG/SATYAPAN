import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  BookOpen,
  Bot,
  Brain,
  FileBarChart,
  FileCheck2,
  Gauge,
  Landmark,
  LayoutDashboard,
  ScrollText,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  Table2,
} from 'lucide-react';

/**
 * Navigation architecture.
 *
 * Three groups, and the grouping is the product's argument: WORK is what an
 * officer does today, UNDERSTAND is why it is happening, and GOVERN is what
 * makes any of it defensible three years later. A flat list of fourteen links
 * would hide that the last group is the reason the first one is trusted.
 */

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  description: string;
  /** Shown in the command palette and the mobile drawer. */
  group: NavGroup;
}

export type NavGroup = 'Work' | 'Understand' | 'Govern';

export const NAV_ITEMS: NavItem[] = [
  {
    href: '/dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    description: 'What is happening across your tenders right now',
    group: 'Work',
  },
  {
    href: '/tenders',
    label: 'Tenders',
    icon: Table2,
    description: 'Every tender you can evaluate',
    group: 'Work',
  },
  {
    href: '/alerts',
    label: 'Alerts',
    icon: ShieldAlert,
    description: 'Exceptions and escalations awaiting response',
    group: 'Work',
  },
  {
    href: '/preflight',
    label: 'Pre-flight',
    icon: FileCheck2,
    description: 'The bidder-facing self-check and compliance passport',
    group: 'Work',
  },
  {
    href: '/analytics',
    label: 'Analytics',
    icon: Activity,
    description: 'Cycle time, coverage, exceptions and fairness',
    group: 'Understand',
  },
  {
    href: '/intelligence',
    label: 'Intelligence',
    icon: Brain,
    description: 'Risk families, collusion screens and the model registry',
    group: 'Understand',
  },
  {
    href: '/ai',
    label: 'Assistant',
    icon: Bot,
    description: 'Ask about a tender — every answer carries its citations',
    group: 'Understand',
  },
  {
    href: '/reports',
    label: 'Reports',
    icon: FileBarChart,
    description: 'Document-shaped output and the Audit Defence Pack',
    group: 'Understand',
  },
  {
    href: '/rule-studio',
    label: 'Rule Studio',
    icon: SlidersHorizontal,
    description: 'Versioned, effective-dated eligibility rules',
    group: 'Govern',
  },
  {
    href: '/audit',
    label: 'Audit trail',
    icon: ScrollText,
    description: 'Verify the hash chain and replay a decision',
    group: 'Govern',
  },
  {
    href: '/sources',
    label: 'Sources',
    icon: Landmark,
    description: 'Integration health, breaker state and rung distribution',
    group: 'Govern',
  },
  {
    href: '/status',
    label: 'Status',
    icon: Gauge,
    description: 'Platform availability and incident history',
    group: 'Govern',
  },
  {
    href: '/settings',
    label: 'Settings',
    icon: Settings,
    description: 'Profile, appearance, security and integrations',
    group: 'Govern',
  },
  {
    href: '/help',
    label: 'Help',
    icon: BookOpen,
    description: 'How verification works, and how to defend a decision',
    group: 'Govern',
  },
];

/** The five links that sit in the desktop top bar. Everything else is ⌘K. */
export const PRIMARY_NAV = ['/dashboard', '/tenders', '/alerts', '/analytics', '/intelligence'];

export const NAV_GROUPS: NavGroup[] = ['Work', 'Understand', 'Govern'];

export interface SidebarSection {
  id: string;
  label: string;
  /** Anchors into the page, so the sidebar is real navigation, not decoration. */
  items: Array<{ id: string; label: string }>;
}

/**
 * Contextual sidebars. Only pages dense enough to need in-page navigation get
 * one — a sidebar with two entries is furniture.
 */
export const SIDEBARS: Record<string, SidebarSection> = {
  '/analytics': {
    id: 'analytics',
    label: 'Analytics',
    items: [
      { id: 'overview', label: 'Overview' },
      { id: 'cycle-time', label: 'Cycle time' },
      { id: 'coverage', label: 'Coverage' },
      { id: 'exceptions', label: 'Exceptions' },
      { id: 'fairness', label: 'Fairness' },
      { id: 'geography', label: 'Geography' },
    ],
  },
  '/intelligence': {
    id: 'intelligence',
    label: 'Intelligence',
    items: [
      { id: 'risk-families', label: 'Risk families' },
      { id: 'forensics', label: 'Forensic detectors' },
      { id: 'collusion', label: 'Collusion screens' },
      { id: 'entity', label: 'Entity resolution' },
      { id: 'registry', label: 'Model registry' },
    ],
  },
  '/settings': {
    id: 'settings',
    label: 'Settings',
    items: [
      { id: 'profile', label: 'Profile' },
      { id: 'appearance', label: 'Appearance' },
      { id: 'notifications', label: 'Notifications' },
      { id: 'security', label: 'Security' },
      { id: 'integrations', label: 'Integrations' },
      { id: 'api', label: 'API' },
      { id: 'team', label: 'Team' },
    ],
  },
  '/help': {
    id: 'help',
    label: 'Documentation',
    items: [
      { id: 'how-it-works', label: 'How verification works' },
      { id: 'trust-tiers', label: 'Trust tiers' },
      { id: 'asymmetry', label: 'The asymmetry principle' },
      { id: 'coverage', label: 'Reading coverage' },
      { id: 'defending', label: 'Defending a decision' },
      { id: 'shortcuts', label: 'Keyboard shortcuts' },
    ],
  },
  '/reports': {
    id: 'reports',
    label: 'Reports',
    items: [
      { id: 'library', label: 'Library' },
      { id: 'tender-report', label: 'Tender evaluation' },
      { id: 'defence-pack', label: 'Audit Defence Pack' },
      { id: 'schedule', label: 'Scheduled' },
    ],
  },
};

export function navItem(href: string): NavItem | undefined {
  return NAV_ITEMS.find((item) => item.href === href);
}
