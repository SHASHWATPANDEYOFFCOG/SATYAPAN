'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import { Command } from 'cmdk';
import { useQuery } from '@tanstack/react-query';
import { Building2, Clock, Languages, Moon, Sun, Users } from 'lucide-react';
import { NAV_GROUPS, NAV_ITEMS } from '@/lib/navigation';
import { repository } from '@/data';
import { DEMO_TENDER_ID } from '@/data/universe';
import { useTheme } from '@/hooks/useTheme';
import { useI18n } from '@/i18n';

/**
 * The global command palette.
 *
 * It is the real navigation surface of this product: the top bar carries five
 * links because everything else lives one keystroke away, categorised, and
 * searchable across tenders and bidders as well as pages. For an officer
 * moving through forty bidders under a deadline, the keyboard path is a
 * throughput feature before it is an accessibility one.
 */

interface PaletteValue {
  open: () => void;
  close: () => void;
  isOpen: boolean;
}

const PaletteContext = createContext<PaletteValue | null>(null);

const RECENT_KEY = 'satyapan.recent-commands';

export function CommandPaletteProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const router = useRouter();
  const { theme, toggle } = useTheme();
  const { locale, setLocale } = useI18n();

  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      if (raw) setRecent(JSON.parse(raw) as string[]);
    } catch {
      /* a locked-down profile must not break the palette */
    }
  }, []);

  // ⌘K from anywhere. Guarded so it never fights typing in a field.
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  const remember = useCallback((href: string) => {
    setRecent((current) => {
      const next = [href, ...current.filter((h) => h !== href)].slice(0, 4);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const tenders = useQuery({
    queryKey: ['tenders'],
    queryFn: () => repository.getTenders(),
    enabled: isOpen,
  });

  const bidders = useQuery({
    queryKey: ['bidders', DEMO_TENDER_ID],
    queryFn: () => repository.getBidders(DEMO_TENDER_ID),
    enabled: isOpen,
  });

  const go = useCallback(
    (href: string) => {
      remember(href);
      setIsOpen(false);
      router.push(href);
    },
    [router, remember],
  );

  const value = useMemo<PaletteValue>(() => ({ open, close, isOpen }), [open, close, isOpen]);

  const recentItems = recent
    .map((href) => NAV_ITEMS.find((item) => item.href === href))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <PaletteContext.Provider value={value}>
      {children}

      <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[70] bg-black/55 animate-fade-in" />
          <Dialog.Content
            aria-describedby={undefined}
            className="glass fixed left-1/2 top-[12vh] z-[70] w-[min(660px,92vw)] -translate-x-1/2 overflow-hidden rounded-lg border border-line-strong shadow-lg animate-fade-up"
          >
            <Dialog.Title className="sr-only">Command palette</Dialog.Title>
            <Command label="Command palette" className="flex flex-col" loop>
              <Command.Input
                placeholder="Search pages, tenders, bidders and actions…"
                className="h-12 border-b border-line bg-transparent px-4 text-body text-text-primary outline-none placeholder:text-text-faint"
              />
              <Command.List className="max-h-[54vh] overflow-y-auto p-2">
                <Command.Empty className="px-3 py-8 text-center text-small text-text-muted">
                  No matches. Try a bidder name, a GeM bid number, or a page.
                </Command.Empty>

                {recentItems.length > 0 ? (
                  <Group heading="Recent">
                    {recentItems.map((item) => (
                      <Item
                        key={`recent-${item.href}`}
                        icon={<Clock className="h-4 w-4" />}
                        label={item.label}
                        meta={item.description}
                        onSelect={() => go(item.href)}
                      />
                    ))}
                  </Group>
                ) : null}

                {NAV_GROUPS.map((group) => (
                  <Group key={group} heading={group}>
                    {NAV_ITEMS.filter((item) => item.group === group).map((item) => (
                      <Item
                        key={item.href}
                        icon={<item.icon className="h-4 w-4" />}
                        label={item.label}
                        meta={item.description}
                        onSelect={() => go(item.href)}
                      />
                    ))}
                  </Group>
                ))}

                {tenders.data && tenders.data.length > 0 ? (
                  <Group heading="Tenders">
                    {tenders.data.map((tender) => (
                      <Item
                        key={tender.tender_id}
                        icon={<Building2 className="h-4 w-4" />}
                        label={tender.title}
                        meta={`${tender.gem_bid_no} · ${tender.unit}`}
                        onSelect={() => go(`/tenders/${tender.tender_id}`)}
                      />
                    ))}
                  </Group>
                ) : null}

                {bidders.data && bidders.data.length > 0 ? (
                  <Group heading="Bidders">
                    {bidders.data.map((bidder) => (
                      <Item
                        key={bidder.bidder_id}
                        icon={<Users className="h-4 w-4" />}
                        label={bidder.legal_name}
                        meta={`CS ${bidder.compliance.score.toFixed(1)} · coverage ${bidder.compliance.coverage.toFixed(0)}% · risk ${bidder.risk.level}`}
                        onSelect={() =>
                          go(`/tenders/${DEMO_TENDER_ID}?bidder=${bidder.bidder_id}`)
                        }
                      />
                    ))}
                  </Group>
                ) : null}

                <Group heading="Actions">
                  <Item
                    icon={theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                    label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
                    shortcut="T"
                    onSelect={() => {
                      toggle();
                      setIsOpen(false);
                    }}
                  />
                  <Item
                    icon={<Languages className="h-4 w-4" />}
                    label={locale === 'en' ? 'हिन्दी में बदलें' : 'Switch to English'}
                    onSelect={() => {
                      setLocale(locale === 'en' ? 'hi' : 'en');
                      setIsOpen(false);
                    }}
                  />
                </Group>
              </Command.List>

              <div className="flex items-center gap-4 border-t border-line px-3 py-2 text-caption text-text-faint">
                <Hint keys="↑↓" label="navigate" />
                <Hint keys="↵" label="open" />
                <Hint keys="esc" label="close" />
              </div>
            </Command>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </PaletteContext.Provider>
  );
}

function Group({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <Command.Group
      heading={heading}
      className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-caption [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-text-faint"
    >
      {children}
    </Command.Group>
  );
}

function Item({
  icon,
  label,
  meta,
  shortcut,
  onSelect,
}: {
  icon: ReactNode;
  label: string;
  meta?: string;
  shortcut?: string;
  onSelect: () => void;
}) {
  return (
    <Command.Item
      value={`${label} ${meta ?? ''}`}
      onSelect={onSelect}
      className="flex cursor-pointer items-center gap-3 rounded-sm px-2 py-2 text-small text-text-secondary data-[selected=true]:bg-surface-2 data-[selected=true]:text-text-primary"
    >
      <span aria-hidden className="shrink-0 text-text-faint">
        {icon}
      </span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {meta ? (
        <span className="hidden shrink-0 truncate font-mono text-caption text-text-faint sm:block sm:max-w-[46%]">
          {meta}
        </span>
      ) : null}
      {shortcut ? (
        <kbd className="shrink-0 rounded border border-line px-1 font-mono text-caption text-text-faint">
          {shortcut}
        </kbd>
      ) : null}
    </Command.Item>
  );
}

function Hint({ keys, label }: { keys: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <kbd className="rounded border border-line px-1 font-mono">{keys}</kbd>
      {label}
    </span>
  );
}

export function useCommandPalette(): PaletteValue {
  const ctx = useContext(PaletteContext);
  if (!ctx) throw new Error('useCommandPalette must be used inside CommandPaletteProvider');
  return ctx;
}
