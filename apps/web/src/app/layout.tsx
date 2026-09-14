import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { Providers } from '@/app/providers';
import '@/styles/base.css';

/**
 * Fonts are self-hosted at build time by next/font: no third-party request at
 * runtime, which matters for a deployment that may sit behind a sovereign
 * egress allow-list. `display: swap` plus the fallback metrics keep CLS at zero.
 */
const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-sans',
  fallback: ['system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-mono',
  fallback: ['SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
});

const TITLE = 'SATYAPAN — Verified Procurement Intelligence';
const DESCRIPTION =
  'Evidence-first bid compliance verification for GeM procurement. Sixteen government sources, forensic document intelligence and a tamper-evident ledger — where every assertion carries its proof and the officer still decides.';

export const metadata: Metadata = {
  title: { default: TITLE, template: '%s · SATYAPAN' },
  description: DESCRIPTION,
  applicationName: 'SATYAPAN',
  keywords: [
    'GeM procurement',
    'bid compliance verification',
    'public procurement',
    'document forensics',
    'audit trail',
    'SIH26100',
  ],
  authors: [{ name: 'SATYAPAN' }],
  openGraph: {
    type: 'website',
    title: TITLE,
    description: DESCRIPTION,
    siteName: 'SATYAPAN',
    locale: 'en_IN',
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
  robots: { index: true, follow: true },
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#07080A' },
    { media: '(prefers-color-scheme: light)', color: '#F7F8FA' },
  ],
  width: 'device-width',
  initialScale: 1,
};

/**
 * Applied before first paint so the officer never sees a flash of the wrong
 * theme. The React hook takes over once hydrated.
 *
 * This is the one `dangerouslySetInnerHTML` in the application and it is safe
 * by construction: the string is a compile-time constant with no interpolation
 * and no user-derived input. Nothing else in the product injects HTML — every
 * value extracted from a bid document is rendered as text, because bid
 * documents are adversary-controlled input.
 */
const THEME_BOOTSTRAP = `(function(){try{var s=localStorage.getItem('satyapan.theme');var t=(s==='light'||s==='dark')?s:(window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');document.documentElement.setAttribute('data-theme',t);}catch(e){document.documentElement.setAttribute('data-theme','dark');}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
      </head>
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
