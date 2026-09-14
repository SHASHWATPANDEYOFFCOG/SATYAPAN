import { useEffect, useState, type ReactNode } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { Languages, Moon, Search, Sun } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useTheme } from '@/hooks/useTheme';
import { LOCALE_LABELS, useI18n, type Locale } from '@/i18n';
import { DATA_MODE } from '@/data';
import { Button } from '@/components/ui/button';
import { CommandPalette } from '@/components/command/command-palette';
import { EvidenceDrawer } from '@/components/evidence/evidence-drawer';

/**
 * One shell, every route.
 *
 * The navigation answers three questions at a glance — where am I, what can I
 * do, where can I go — and carries the current tender context when the officer
 * is inside one, because "which tender am I deciding on" is not a detail.
 */

const NAV = [
  { to: '/', labelKey: 'nav.overview' as const, exact: true },
  { to: '/tenders', labelKey: 'nav.tenders' as const, exact: false },
];

export function AppShell({ children }: { children: ReactNode }): JSX.Element {
  const { t } = useI18n();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const onScroll = (): void => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // The palette is available from every page. It must never fight typing.
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="min-h-screen bg-bg">
      <a href="#main" className="skip-link">
        {t('app.skipToContent')}
      </a>

      <header
        className={cn(
          'sticky top-0 z-30 transition-all duration-normal ease-move',
          scrolled ? 'glass border-b border-line shadow-card' : 'border-b border-transparent',
        )}
      >
        <nav
          aria-label="Primary"
          className="mx-auto flex h-14 max-w-[1600px] items-center gap-4 px-4"
        >
          <Link to="/" className="flex shrink-0 items-baseline gap-2 rounded-sm">
            <span className="text-h3 font-semibold tracking-tight text-text-primary">
              {t('app.name')}
            </span>
            <span className="hidden text-caption uppercase tracking-[0.18em] text-text-faint sm:inline">
              {t('app.tagline')}
            </span>
          </Link>

          <ul className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => {
              const active = item.exact ? pathname === item.to : pathname.startsWith(item.to);
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={cn(
                      'rounded-sm px-3 py-1.5 text-small transition-colors duration-fast',
                      active
                        ? 'bg-surface-2 text-text-primary'
                        : 'text-text-muted hover:text-text-primary',
                    )}
                    aria-current={active ? 'page' : undefined}
                  >
                    {t(item.labelKey)}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden items-center gap-2 rounded-sm border border-line bg-surface px-3 py-1.5 text-small text-text-faint transition-colors duration-fast hover:border-line-strong hover:text-text-muted sm:flex"
            >
              <Search aria-hidden className="h-3.5 w-3.5" />
              {t('nav.commandHint')}
              <kbd className="ml-2 rounded border border-line px-1 font-mono text-caption">⌘K</kbd>
            </button>

            <LanguageToggle />
            <ThemeToggle />

            {DATA_MODE === 'demo' ? (
              <span
                title="Running against the seeded demo universe. No backend, no live government API."
                className="hidden rounded border border-saffron-border bg-saffron-soft px-2 py-0.5 font-mono text-caption uppercase tracking-wider text-saffron lg:inline"
              >
                demo data
              </span>
            ) : null}
          </div>
        </nav>
      </header>

      <main id="main" className="mx-auto max-w-[1600px] px-4 py-6">
        {children}
      </main>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      <EvidenceDrawer />
    </div>
  );
}

function ThemeToggle(): JSX.Element {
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

function LanguageToggle(): JSX.Element {
  const { locale, setLocale, t } = useI18n();
  const next: Locale = locale === 'en' ? 'hi' : 'en';
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => setLocale(next)}
      aria-label={`${t('nav.language')}: ${LOCALE_LABELS[next]}`}
      className="gap-1.5"
    >
      <Languages aria-hidden className="h-4 w-4" />
      <span className="hidden text-caption uppercase tracking-wider sm:inline">{locale}</span>
    </Button>
  );
}
