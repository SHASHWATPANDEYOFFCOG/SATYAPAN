'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, Bot, Languages, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { NAV_GROUPS, NAV_ITEMS, PRIMARY_NAV, SIDEBARS } from '@/lib/navigation';
import { useTheme } from '@/hooks/useTheme';
import { useI18n } from '@/i18n';
import { DATA_MODE } from '@/data';
import { Button } from '@/components/ui/button';
import { useCommandPalette } from '@/components/command/command-palette';
import { EvidenceDrawer } from '@/components/evidence/evidence-drawer';
import { AmbientField, CursorGlow } from '@/components/visuals/ambient-field';
import { ContextualSidebar } from './contextual-sidebar';
import { RouteTransition } from './route-transition';

/**
 * One shell, every console route.
 *
 * The top bar answers three questions at a glance — where am I, what can I do,
 * where can I go — and only five links live there. The rest are one keystroke
 * away, because a bar with fourteen links answers none of those questions.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const { open: openPalette } = useCommandPalette();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebar = SIDEBARS[pathname ?? ''];

  useEffect(() => {
    const onScroll = (): void => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the mobile drawer on navigation, and lock the body while it is open.
  useEffect(() => setMobileOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  return (
    <div className="relative min-h-screen">
      <AmbientField variant="page" />
      <CursorGlow />

      <a href="#main" className="skip-link">
        {t('app.skipToContent')}
      </a>

      <header
        className={cn(
          'sticky top-0 z-40 transition-all duration-normal ease-move',
          scrolled ? 'glass border-b border-line shadow-card' : 'border-b border-transparent',
        )}
      >
        <nav aria-label="Primary" className="mx-auto flex h-14 max-w-[1680px] items-center gap-3 px-4">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            aria-expanded={mobileOpen}
            className="-ml-1 rounded-sm p-2 text-text-muted transition-colors duration-fast hover:text-text-primary lg:hidden"
          >
            <Menu aria-hidden className="h-5 w-5" />
          </button>

          <Link href="/dashboard" className="flex shrink-0 items-center gap-2 rounded-sm">
            <Mark />
            <span className="text-body font-semibold tracking-tight text-text-primary">
              SATYAPAN
            </span>
          </Link>

          <ul className="ml-2 hidden items-center gap-0.5 lg:flex">
            {PRIMARY_NAV.map((href) => {
              const item = NAV_ITEMS.find((n) => n.href === href);
              if (!item) return null;
              const active = pathname === href || pathname?.startsWith(`${href}/`);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'relative rounded-sm px-3 py-1.5 text-small transition-colors duration-fast',
                      active
                        ? 'text-text-primary'
                        : 'text-text-muted hover:text-text-primary',
                    )}
                  >
                    {item.label}
                    {active ? (
                      <span
                        aria-hidden
                        className="absolute inset-x-3 -bottom-[13px] h-[2px] rounded-full bg-accent"
                      />
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={openPalette}
              className="hidden items-center gap-2 rounded-sm border border-line bg-surface/60 px-3 py-1.5 text-small text-text-faint transition-colors duration-fast hover:border-line-strong hover:text-text-muted sm:flex"
            >
              <Search aria-hidden className="h-3.5 w-3.5" />
              <span>Search</span>
              <kbd className="ml-3 rounded border border-line px-1 font-mono text-caption">⌘K</kbd>
            </button>

            <button
              type="button"
              onClick={openPalette}
              aria-label="Search"
              className="rounded-sm p-2 text-text-muted transition-colors duration-fast hover:text-text-primary sm:hidden"
            >
              <Search aria-hidden className="h-4 w-4" />
            </button>

            <Link
              href="/ai"
              aria-label="AI assistant"
              className={cn(
                'rounded-sm border p-2 transition-colors duration-fast',
                pathname === '/ai'
                  ? 'border-ai-border bg-ai-soft text-ai'
                  : 'border-transparent text-text-muted hover:border-ai-border hover:bg-ai-soft hover:text-ai',
              )}
            >
              <Bot aria-hidden className="h-4 w-4" />
            </Link>

            <Link
              href="/alerts"
              aria-label="Alerts — 5 open exceptions"
              className="relative rounded-sm p-2 text-text-muted transition-colors duration-fast hover:text-text-primary"
            >
              <Bell aria-hidden className="h-4 w-4" />
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-danger" />
            </Link>

            <LanguageToggle />
            <ThemeToggle />

            {DATA_MODE === 'demo' ? (
              <span
                title="Running against the seeded demo universe — no backend and no live government API."
                className="ml-1 hidden rounded border border-saffron-border bg-saffron-soft px-2 py-0.5 font-mono text-caption uppercase tracking-wider text-saffron xl:inline"
              >
                demo
              </span>
            ) : null}
          </div>
        </nav>
      </header>

      <div className="mx-auto flex max-w-[1680px] gap-6 px-4 py-6">
        {sidebar ? <ContextualSidebar section={sidebar} /> : null}
        <main id="main" className="min-w-0 flex-1">
          <RouteTransition>{children}</RouteTransition>
        </main>
      </div>

      <MobileDrawer open={mobileOpen} onClose={() => setMobileOpen(false)} pathname={pathname ?? ''} />
      <EvidenceDrawer />
    </div>
  );
}

function Mark() {
  return (
    <svg width="22" height="22" viewBox="0 0 32 32" fill="none" aria-hidden className="shrink-0">
      <path
        d="M16 4.5 26 9v7.8c0 6-4.1 10.7-10 12.2-5.9-1.5-10-6.2-10-12.2V9l10-4.5Z"
        stroke="var(--accent)"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="m11.4 16.4 3.3 3.3 6.1-6.6"
        stroke="var(--success)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const { t } = useI18n();
  return (
    <Button variant="ghost" size="icon" onClick={toggle} aria-label={t('nav.theme')}>
      {theme === 'dark' ? (
        <Sun aria-hidden className="h-4 w-4" />
      ) : (
        <Moon aria-hidden className="h-4 w-4" />
      )}
    </Button>
  );
}

function LanguageToggle() {
  const { locale, setLocale, t } = useI18n();
  const next = locale === 'en' ? 'hi' : 'en';
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setLocale(next)}
      aria-label={`${t('nav.language')}: ${next === 'hi' ? 'हिन्दी' : 'English'}`}
    >
      <Languages aria-hidden className="h-4 w-4" />
    </Button>
  );
}

/**
 * Mobile navigation is a drawer with the full grouped map — not the desktop
 * bar squeezed down. Every destination stays reachable with one thumb.
 */
function MobileDrawer({
  open,
  onClose,
  pathname,
}: {
  open: boolean;
  onClose: () => void;
  pathname: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div
        className="absolute inset-0 bg-black/55 animate-fade-in"
        onClick={onClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Navigation"
        className="glass absolute inset-y-0 left-0 w-[min(320px,86vw)] overflow-y-auto border-r border-line-strong p-4 animate-slide-in-right"
      >
        <div className="mb-4 flex items-center justify-between">
          <span className="text-body font-semibold text-text-primary">SATYAPAN</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="rounded-sm p-2 text-text-muted hover:text-text-primary"
          >
            <X aria-hidden className="h-4 w-4" />
          </button>
        </div>

        {NAV_GROUPS.map((group) => (
          <div key={group} className="mb-4">
            <p className="mb-1 px-2 text-caption uppercase tracking-wider text-text-faint">
              {group}
            </p>
            <ul>
              {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        // 44px minimum touch target.
                        'flex min-h-[44px] items-center gap-3 rounded-sm px-2 text-small transition-colors duration-fast',
                        active
                          ? 'bg-accent-soft text-text-primary'
                          : 'text-text-muted hover:bg-surface-2 hover:text-text-primary',
                      )}
                    >
                      <item.icon aria-hidden className="h-4 w-4 shrink-0" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
