'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button } from './button';

/**
 * Progressive-disclosure filtering.
 *
 * It opens as a single search field, because that is what most officers reach
 * for first. Facets appear when asked for, and whatever is active is always
 * visible as a removable chip — a filter you cannot see is a filter you will
 * forget you applied, and then you will wonder where half your bidders went.
 *
 * On mobile the facet panel becomes a bottom sheet, which is where a thumb is.
 */

export interface FacetOption {
  value: string;
  label: string;
  count?: number;
}

export interface Facet {
  id: string;
  label: string;
  options: FacetOption[];
}

export interface ActiveChip {
  facetId: string;
  facetLabel: string;
  value: string;
  valueLabel: string;
}

export function FilterBar({
  search,
  onSearch,
  placeholder = 'Search…',
  facets,
  selected,
  onToggle,
  onClear,
  trailing,
}: {
  search: string;
  onSearch: (value: string) => void;
  placeholder?: string;
  facets: Facet[];
  /** facetId → selected values. */
  selected: Record<string, string[]>;
  onToggle: (facetId: string, value: string) => void;
  onClear: () => void;
  trailing?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(search);

  // Debounced into URL state: typing should not push a history entry per key.
  useEffect(() => {
    const id = window.setTimeout(() => {
      if (draft !== search) onSearch(draft);
    }, 220);
    return () => window.clearTimeout(id);
  }, [draft, search, onSearch]);

  useEffect(() => setDraft(search), [search]);

  const chips: ActiveChip[] = facets.flatMap((facet) =>
    (selected[facet.id] ?? []).map((value) => ({
      facetId: facet.id,
      facetLabel: facet.label,
      value,
      valueLabel: facet.options.find((o) => o.value === value)?.label ?? value,
    })),
  );

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-faint"
          />
          <input
            type="search"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            className="h-10 w-full rounded-sm border border-line bg-surface pl-9 pr-3 text-small text-text-primary outline-none transition-colors duration-fast placeholder:text-text-faint focus:border-accent-border"
          />
        </div>

        <Button
          variant={open ? 'primary' : 'outline'}
          size="md"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="filter-facets"
        >
          <SlidersHorizontal aria-hidden className="h-3.5 w-3.5" />
          Filters
          {chips.length > 0 ? (
            <span className="tabular ml-1 rounded-full bg-accent-soft px-1.5 text-caption text-accent">
              {chips.length}
            </span>
          ) : null}
        </Button>

        {trailing}
      </div>

      {chips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {chips.map((chip) => (
            <button
              key={`${chip.facetId}:${chip.value}`}
              type="button"
              onClick={() => onToggle(chip.facetId, chip.value)}
              className="inline-flex items-center gap-1.5 rounded-full border border-accent-border bg-accent-soft px-2.5 py-1 text-caption text-text-secondary transition-colors duration-fast hover:border-accent"
            >
              <span className="text-text-faint">{chip.facetLabel}:</span>
              {chip.valueLabel}
              <X aria-hidden className="h-3 w-3" />
              <span className="sr-only">Remove filter</span>
            </button>
          ))}
          <button
            type="button"
            onClick={onClear}
            className="rounded px-2 py-1 text-caption text-text-faint underline-offset-2 hover:text-text-secondary hover:underline"
          >
            Clear all
          </button>
        </div>
      ) : null}

      {open ? (
        <>
          {/* Desktop: inline panel. Mobile: bottom sheet. */}
          <div
            id="filter-facets"
            className={cn(
              'rounded-md border border-line bg-surface p-3',
              'max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-50 max-sm:max-h-[70vh] max-sm:overflow-y-auto max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 max-sm:shadow-lg',
            )}
          >
            <div className="mb-2 flex items-center justify-between sm:hidden">
              <p className="text-small font-medium text-text-primary">Filters</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close filters"
                className="rounded p-2 text-text-muted"
              >
                <X aria-hidden className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {facets.map((facet) => (
                <fieldset key={facet.id}>
                  <legend className="mb-1.5 text-caption uppercase tracking-wider text-text-faint">
                    {facet.label}
                  </legend>
                  <div className="space-y-1">
                    {facet.options.map((option) => {
                      const checked = (selected[facet.id] ?? []).includes(option.value);
                      return (
                        <label
                          key={option.value}
                          className="flex min-h-[32px] cursor-pointer items-center gap-2 rounded-sm px-1 text-small text-text-secondary transition-colors duration-fast hover:bg-surface-2"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggle(facet.id, option.value)}
                            className="h-3.5 w-3.5 accent-[var(--accent)]"
                          />
                          <span className="flex-1 truncate">{option.label}</span>
                          {option.count !== undefined ? (
                            <span className="tabular font-mono text-caption text-text-faint">
                              {option.count}
                            </span>
                          ) : null}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
            </div>
          </div>
          <div
            aria-hidden
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 bg-black/40 sm:hidden"
          />
        </>
      ) : null}
    </div>
  );
}

/**
 * Reads and writes filter state through the URL.
 *
 * Views become bookmarkable and shareable, the back button behaves, and an
 * officer can send a colleague a link to exactly what they are looking at —
 * which is how a second opinion actually gets asked for.
 */
export function parseListParam(value: string | null): string[] {
  return value ? value.split(',').filter(Boolean) : [];
}

export function toggleInList(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}
