'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';
import { useReducedMotion } from '@/hooks/useMediaQuery';

/**
 * The ambient background.
 *
 * Five static layers — base, radial glow, gradient field, grid, noise — plus
 * one optional cursor-reactive light. The grain layer is not decoration: flat
 * dark gradients band badly on 8-bit panels, and a little noise is what stops
 * the hero looking like a JPEG artefact.
 *
 * Everything here is `pointer-events: none` and `aria-hidden`. It never
 * intercepts a click and never reaches a screen reader.
 */
export function AmbientField({
  variant = 'page',
  className,
}: {
  /** `hero` is brighter and taller; `page` is a quiet wash behind a console. */
  variant?: 'hero' | 'page';
  className?: string;
}) {
  const hero = variant === 'hero';

  return (
    <div
      aria-hidden
      className={cn(
        'ambient-layer pointer-events-none absolute inset-x-0 top-0 -z-10 overflow-hidden',
        hero ? 'h-[820px]' : 'h-[420px]',
        className,
      )}
    >
      {/* Radial glow, anchored top-centre so it reads as light entering the
          page rather than a blob floating in it. */}
      <div
        className="absolute inset-x-0 top-0 h-full"
        style={{
          background: hero
            ? 'radial-gradient(ellipse 900px 520px at 50% -8%, var(--ambient-1), transparent 62%)'
            : 'radial-gradient(ellipse 1100px 340px at 50% -20%, var(--ambient-1), transparent 68%)',
        }}
      />

      {/* A second, cooler field offset to one side. Two lights read as a room;
          one reads as a spotlight. */}
      <div
        className="absolute inset-x-0 top-0 h-full"
        style={{
          background:
            'radial-gradient(ellipse 620px 380px at 82% 8%, var(--ambient-2), transparent 60%)',
        }}
      />

      {/* Architectural grid, fading out as it descends. */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(var(--grid-line) 1px, transparent 1px), linear-gradient(90deg, var(--grid-line) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          maskImage: 'linear-gradient(to bottom, black, transparent 85%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black, transparent 85%)',
        }}
      />

      {/* Grain, to kill banding across the gradients. */}
      <div
        className="absolute inset-0 opacity-[0.16] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E\")",
        }}
      />
    </div>
  );
}

/**
 * A cursor-following light with real inertia.
 *
 * Written straight to CSS custom properties inside a rAF loop so it never
 * triggers a React render — a glow that re-rendered the page sixty times a
 * second would be an absurd price for an atmospheric effect. Desktop and
 * fine-pointer only; disabled entirely under reduced motion.
 */
export function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    if (!window.matchMedia('(min-width: 1024px) and (pointer: fine)').matches) return;

    const el = ref.current;
    if (!el) return;

    let targetX = window.innerWidth / 2;
    let targetY = 200;
    let x = targetX;
    let y = targetY;
    let frame = 0;
    let visible = false;

    const onMove = (event: PointerEvent): void => {
      targetX = event.clientX;
      targetY = event.clientY;
      if (!visible) {
        visible = true;
        el.style.opacity = '1';
      }
    };

    const onLeave = (): void => {
      visible = false;
      el.style.opacity = '0';
    };

    const tick = (): void => {
      // Critically damped enough to feel like weight, not lag.
      x += (targetX - x) * 0.055;
      y += (targetY - y) * 0.055;
      el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0) translate(-50%, -50%)`;
      frame = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    frame = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(frame);
    };
  }, [reduced]);

  if (reduced) return null;

  return (
    <div
      ref={ref}
      aria-hidden
      className="cursor-glow pointer-events-none fixed left-0 top-0 -z-10 hidden h-[560px] w-[560px] rounded-full opacity-0 transition-opacity duration-complex lg:block"
      style={{
        background:
          'radial-gradient(circle, rgba(var(--accent-rgb), 0.085) 0%, rgba(var(--accent-rgb), 0.03) 38%, transparent 68%)',
      }}
    />
  );
}

/**
 * Tracks the pointer within a single card and writes --mx/--my for the
 * `.card-glow` highlight. Attach with {...useCardGlow()} on any surface that
 * earns it — not on every card, or the effect stops meaning anything.
 */
export function useCardGlow() {
  return {
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`);
      event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`);
    },
  };
}
