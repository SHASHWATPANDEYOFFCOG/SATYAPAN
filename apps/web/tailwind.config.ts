import type { Config } from 'tailwindcss';

/**
 * Every colour here resolves to a CSS custom property defined in
 * src/styles/tokens.css. No component may reference a raw hex — retheming
 * the entire application is a single-file edit, and light/dark are both
 * first-class because they are the same token names with different values.
 */
export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: {
          DEFAULT: 'var(--surface)',
          2: 'var(--surface-2)',
          elevated: 'var(--surface-elevated)',
          hover: 'var(--surface-hover)',
        },
        text: {
          primary: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
          faint: 'var(--text-faint)',
        },
        line: {
          DEFAULT: 'var(--border)',
          strong: 'var(--border-strong)',
          stronger: 'var(--border-stronger)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          hover: 'var(--accent-hover)',
          soft: 'var(--accent-soft)',
          border: 'var(--accent-border)',
          fg: 'var(--accent-fg)',
        },
        saffron: {
          DEFAULT: 'var(--saffron)',
          soft: 'var(--saffron-soft)',
          border: 'var(--saffron-border)',
        },
        success: {
          DEFAULT: 'var(--success)',
          soft: 'var(--success-soft)',
          border: 'var(--success-border)',
        },
        warning: {
          DEFAULT: 'var(--warning)',
          soft: 'var(--warning-soft)',
          border: 'var(--warning-border)',
        },
        danger: {
          DEFAULT: 'var(--danger)',
          soft: 'var(--danger-soft)',
          border: 'var(--danger-border)',
        },
        info: {
          DEFAULT: 'var(--info)',
          soft: 'var(--info-soft)',
          border: 'var(--info-border)',
        },
        // AI appears only where a model actually acted, so the officer can
        // always tell the difference between a rule and a suggestion.
        ai: {
          DEFAULT: 'var(--ai)',
          2: 'var(--ai-2)',
          soft: 'var(--ai-soft)',
          border: 'var(--ai-border)',
        },
        series: {
          1: 'var(--series-1)',
          2: 'var(--series-2)',
          3: 'var(--series-3)',
          4: 'var(--series-4)',
          5: 'var(--series-5)',
          6: 'var(--series-6)',
        },
        // Trust tiers: a five-step authority scale. Always paired with a
        // text label in TierBadge — colour never carries this alone.
        tier: {
          0: 'var(--tier-0)',
          1: 'var(--tier-1)',
          2: 'var(--tier-2)',
          3: 'var(--tier-3)',
          4: 'var(--tier-4)',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        // Identifiers, hashes, timestamps and system states are mono.
        // It is part of the voice: it makes data read as data.
        mono: ['var(--font-mono)', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      fontSize: {
        display: ['3.25rem', { lineHeight: '1.05', letterSpacing: '-0.03em', fontWeight: '600' }],
        h1: ['2.125rem', { lineHeight: '1.15', letterSpacing: '-0.022em', fontWeight: '600' }],
        h2: ['1.5rem', { lineHeight: '1.25', letterSpacing: '-0.018em', fontWeight: '600' }],
        h3: ['1.125rem', { lineHeight: '1.35', letterSpacing: '-0.012em', fontWeight: '600' }],
        body: ['0.9375rem', { lineHeight: '1.6', letterSpacing: '-0.006em' }],
        small: ['0.8125rem', { lineHeight: '1.5', letterSpacing: '0' }],
        caption: ['0.6875rem', { lineHeight: '1.4', letterSpacing: '0.04em' }],
      },
      spacing: {
        // 8px rhythm. No arbitrary one-off margins.
        1: '4px',
        2: '8px',
        3: '12px',
        4: '16px',
        6: '24px',
        8: '32px',
        10: '40px',
        12: '48px',
        16: '64px',
        20: '80px',
        24: '96px',
        32: '128px',
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        DEFAULT: 'var(--radius-md)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
        '2xl': 'var(--radius-2xl)',
      },
      transitionDuration: {
        fast: '150ms',
        normal: '250ms',
        emphasis: '400ms',
        complex: '650ms',
      },
      transitionTimingFunction: {
        enter: 'cubic-bezier(0.16, 1, 0.3, 1)',
        move: 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
      boxShadow: {
        sm: 'var(--shadow-sm)',
        card: 'var(--shadow-sm)',
        md: 'var(--shadow-md)',
        elevated: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
        overlay: 'var(--shadow-lg)',
      },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-in-right': {
          from: { opacity: '0', transform: 'translateX(16px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.45' },
        },
        // The leading edge of a live series: a point that just arrived.
        'ping-soft': {
          '0%': { transform: 'scale(1)', opacity: '0.7' },
          '75%, 100%': { transform: 'scale(2.4)', opacity: '0' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 250ms cubic-bezier(0.16, 1, 0.3, 1)',
        'fade-in': 'fade-in 250ms cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-in-right': 'slide-in-right 250ms cubic-bezier(0.16, 1, 0.3, 1)',
        'pulse-soft': 'pulse-soft 2s ease-in-out infinite',
        'ping-soft': 'ping-soft 2s cubic-bezier(0, 0, 0.2, 1) infinite',
        shimmer: 'shimmer 1.8s infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
