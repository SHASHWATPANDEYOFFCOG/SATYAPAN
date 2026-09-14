'use client';

import { useEffect, useState } from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { SidebarSection } from '@/lib/navigation';

/**
 * In-page navigation for the dense pages.
 *
 * It tracks which section is actually in view with an IntersectionObserver
 * rather than trusting the last click, so the active state stays honest when
 * the officer scrolls instead of clicking. Collapses to a rail on demand and
 * disappears entirely below lg, where the page flows as one column.
 */
export function ContextualSidebar({ section }: { section: SidebarSection }) {
  const [collapsed, setCollapsed] = useState(false);
  const [active, setActive] = useState(section.items[0]?.id ?? '');

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible?.target.id) setActive(visible.target.id);
      },
      // Bias towards the upper third: the heading you are reading, not the one
      // scrolling off the bottom.
      { rootMargin: '-72px 0px -62% 0px', threshold: 0 },
    );

    for (const item of section.items) {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [section]);

  return (
    <aside
      aria-label={`${section.label} sections`}
      className={cn(
        'sticky top-20 hidden h-fit shrink-0 lg:block',
        collapsed ? 'w-12' : 'w-52',
        'transition-[width] duration-normal ease-move',
      )}
    >
      <div className="flex items-center justify-between gap-2 px-2 pb-2">
        {!collapsed ? (
          <span className="text-caption uppercase tracking-wider text-text-faint">
            {section.label}
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? 'Expand section navigation' : 'Collapse section navigation'}
          aria-expanded={!collapsed}
          className="rounded-sm p-1.5 text-text-faint transition-colors duration-fast hover:text-text-primary"
        >
          {collapsed ? (
            <PanelLeftOpen aria-hidden className="h-4 w-4" />
          ) : (
            <PanelLeftClose aria-hidden className="h-4 w-4" />
          )}
        </button>
      </div>

      <nav>
        <ul className="space-y-0.5">
          {section.items.map((item) => {
            const isActive = active === item.id;
            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  aria-current={isActive ? 'location' : undefined}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    'relative flex items-center gap-2 rounded-sm px-2 py-1.5 text-small transition-colors duration-fast',
                    isActive
                      ? 'bg-surface-2 text-text-primary'
                      : 'text-text-muted hover:bg-surface-2/60 hover:text-text-secondary',
                    collapsed && 'justify-center',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'h-1.5 w-1.5 shrink-0 rounded-full transition-colors duration-fast',
                      isActive ? 'bg-accent' : 'bg-line-stronger',
                    )}
                  />
                  {!collapsed ? <span className="truncate">{item.label}</span> : null}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
