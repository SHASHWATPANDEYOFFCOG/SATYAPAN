import { useEffect } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Command } from 'cmdk';
import { useNavigate } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import {
  Building2,
  FileSearch,
  LayoutDashboard,
  Moon,
  Network,
  Sun,
  Languages,
} from 'lucide-react';
import { repository } from '@/data';
import { useTheme } from '@/hooks/useTheme';
import { useI18n } from '@/i18n';
import { DEMO_TENDER_ID } from '@/data/universe';

/**
 * The command palette. Categorised results, keyboard-first, and reachable from
 * every page — for an officer moving through forty bidders under a deadline,
 * a keyboard path is a throughput feature before it is an accessibility one.
 */
export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}): JSX.Element {
  const navigate = useNavigate();
  const { toggle: toggleTheme, theme } = useTheme();
  const { locale, setLocale } = useI18n();

  const tenders = useQuery({
    queryKey: ['tenders'],
    queryFn: () => repository.getTenders(),
    enabled: open,
  });

  const bidders = useQuery({
    queryKey: ['bidders', DEMO_TENDER_ID],
    queryFn: () => repository.getBidders(DEMO_TENDER_ID),
    enabled: open,
  });

  // Reset scroll position each time it opens so the first result is visible.
  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => {
      document.querySelector<HTMLInputElement>('[cmdk-input]')?.focus();
    }, 0);
    return () => window.clearTimeout(id);
  }, [open]);

  const run = (fn: () => void): void => {
    onOpenChange(false);
    fn();
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[12vh] z-50 w-[min(640px,92vw)] -translate-x-1/2 overflow-hidden rounded-lg border border-line-strong bg-surface-elevated shadow-overlay"
        >
          <Dialog.Title className="sr-only">Command palette</Dialog.Title>
          <Command label="Command palette" className="flex flex-col">
            <Command.Input
              placeholder="Search tenders, bidders and actions…"
              className="h-12 border-b border-line bg-transparent px-4 text-body text-text-primary outline-none placeholder:text-text-faint"
            />
            <Command.List className="max-h-[50vh] overflow-y-auto p-2">
              <Command.Empty className="px-3 py-6 text-center text-small text-text-muted">
                No matches. Try a bidder name or a GeM bid number.
              </Command.Empty>

              <Command.Group heading="Navigation" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-caption [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-text-faint">
                <Item
                  icon={<LayoutDashboard className="h-4 w-4" />}
                  label="Overview"
                  onSelect={() => run(() => void navigate({ to: '/' }))}
                />
                <Item
                  icon={<Building2 className="h-4 w-4" />}
                  label="All tenders"
                  onSelect={() => run(() => void navigate({ to: '/tenders' }))}
                />
              </Command.Group>

              {tenders.data && tenders.data.length > 0 ? (
                <Command.Group heading="Tenders" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-caption [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-text-faint">
                  {tenders.data.map((tender) => (
                    <Item
                      key={tender.tender_id}
                      icon={<FileSearch className="h-4 w-4" />}
                      label={tender.title}
                      meta={tender.gem_bid_no}
                      onSelect={() =>
                        run(() =>
                          void navigate({
                            to: '/tenders/$tenderId',
                            params: { tenderId: tender.tender_id },
                          }),
                        )
                      }
                    />
                  ))}
                </Command.Group>
              ) : null}

              {bidders.data && bidders.data.length > 0 ? (
                <Command.Group heading="Bidders" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-caption [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-text-faint">
                  {bidders.data.map((bidder) => (
                    <Item
                      key={bidder.bidder_id}
                      icon={<Network className="h-4 w-4" />}
                      label={bidder.legal_name}
                      meta={`CS ${bidder.compliance.score.toFixed(1)} · coverage ${bidder.compliance.coverage.toFixed(0)}% · risk ${bidder.risk.level}`}
                      onSelect={() =>
                        run(() =>
                          void navigate({
                            to: '/tenders/$tenderId',
                            params: { tenderId: DEMO_TENDER_ID },
                            search: { bidder: bidder.bidder_id },
                          }),
                        )
                      }
                    />
                  ))}
                </Command.Group>
              ) : null}

              <Command.Group heading="Settings" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-caption [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-text-faint">
                <Item
                  icon={theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
                  onSelect={() => run(toggleTheme)}
                />
                <Item
                  icon={<Languages className="h-4 w-4" />}
                  label={locale === 'en' ? 'हिन्दी में बदलें' : 'Switch to English'}
                  onSelect={() => run(() => setLocale(locale === 'en' ? 'hi' : 'en'))}
                />
              </Command.Group>
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Item({
  icon,
  label,
  meta,
  onSelect,
}: {
  icon: JSX.Element;
  label: string;
  meta?: string;
  onSelect: () => void;
}): JSX.Element {
  return (
    <Command.Item
      value={`${label} ${meta ?? ''}`}
      onSelect={onSelect}
      className="flex cursor-pointer items-center gap-3 rounded-sm px-2 py-2 text-small text-text-secondary data-[selected=true]:bg-surface-2 data-[selected=true]:text-text-primary"
    >
      <span aria-hidden className="text-text-faint">
        {icon}
      </span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {meta ? (
        <span className="shrink-0 font-mono text-caption text-text-faint">{meta}</span>
      ) : null}
    </Command.Item>
  );
}
