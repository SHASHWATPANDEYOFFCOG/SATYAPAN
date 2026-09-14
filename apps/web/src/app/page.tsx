import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, FileCheck2, Lock, ScanEye, Scale, Network, Gauge } from 'lucide-react';
import { AmbientField, CursorGlow } from '@/components/visuals/ambient-field';
import { HeroPipeline, HeroTrend } from '@/components/landing/hero-pipeline';
import { Scrollytelling } from '@/components/landing/scrollytelling';
import { MagneticLink } from '@/components/landing/magnetic-link';

export const metadata: Metadata = {
  title: 'SATYAPAN — Verified Procurement Intelligence',
  alternates: { canonical: '/' },
};

/**
 * The landing page.
 *
 * A public, unauthenticated surface with a composition nothing else in the
 * product shares: it argues, rather than operates. It is a Server Component —
 * only the hero preview and the scroll narrative ship JavaScript — because the
 * first viewport of a public page should not wait on a bundle.
 */
export default function LandingPage() {
  return (
    <div className="relative min-h-screen">
      <AmbientField variant="hero" />
      <CursorGlow />

      {/* Public nav: deliberately lighter than the console shell. */}
      <header className="sticky top-0 z-40 border-b border-transparent">
        <nav
          aria-label="Primary"
          className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4"
        >
          <span className="flex items-center gap-2">
            <svg width="22" height="22" viewBox="0 0 32 32" fill="none" aria-hidden>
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
            <span className="text-body font-semibold tracking-tight text-text-primary">
              SATYAPAN
            </span>
          </span>

          <div className="flex items-center gap-2">
            <Link
              href="/preflight"
              className="hidden rounded-sm px-3 py-2 text-small text-text-muted transition-colors duration-fast hover:text-text-primary sm:block"
            >
              For bidders
            </Link>
            <Link
              href="/help"
              className="hidden rounded-sm px-3 py-2 text-small text-text-muted transition-colors duration-fast hover:text-text-primary sm:block"
            >
              Documentation
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-sm border border-line-strong bg-surface/60 px-3 py-2 text-small text-text-primary transition-colors duration-fast hover:border-accent-border hover:bg-accent-soft"
            >
              Open the console
              <ArrowRight aria-hidden className="h-3.5 w-3.5" />
            </Link>
          </div>
        </nav>
      </header>

      <main id="main">
        {/* ---- Hero ---- */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:pt-16">
          <p className="font-mono text-caption uppercase tracking-[0.2em] text-accent">
            Smart India Hackathon 2026 · SIH26100 · CPCL
          </p>

          <h1 className="mt-4 max-w-3xl text-[clamp(2.25rem,6vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-text-primary">
            Every rupee the government spends passes through someone reading PDFs.
          </h1>

          <p className="mt-5 max-w-2xl text-[1.0625rem] leading-relaxed text-text-secondary">
            Fourteen compliance checks. Sixteen government portals. One officer, opening tabs by
            hand, with no record of what they saw or when. SATYAPAN replaces that browsing with an
            evidence pipeline — and hands back a dossier where{' '}
            <span className="text-text-primary">every single assertion is a link to its own proof</span>.
          </p>

          <p className="mt-4 max-w-2xl text-body text-text-muted">
            The officer still decides. They decide faster, and they can prove three years later
            exactly why.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <MagneticLink
              href="/tenders/TND-4471299"
              className="inline-flex items-center gap-2 rounded-sm bg-accent px-5 py-2.5 text-small font-medium text-accent-fg shadow-md transition-colors duration-fast hover:bg-accent-hover"
            >
              See a live tender
              <ArrowRight aria-hidden className="h-4 w-4" />
            </MagneticLink>
            <Link
              href="/help#how-it-works"
              className="inline-flex items-center gap-2 rounded-sm border border-line-strong px-5 py-2.5 text-small text-text-secondary transition-colors duration-fast hover:bg-surface-2 hover:text-text-primary"
            >
              How verification works
            </Link>
          </div>

          <div className="mt-12">
            <HeroPipeline />
          </div>
        </section>

        {/* ---- The evidence ---- */}
        <section className="border-y border-line bg-surface/30">
          <div className="mx-auto max-w-6xl px-4 py-14">
            <p className="max-w-2xl text-body text-text-secondary">
              This is not a hypothetical problem. The Comptroller and Auditor General audited Indian
              e-procurement and found that bidder credentials were never actually verified — the
              <code className="mx-1 rounded bg-surface-2 px-1 font-mono text-small">verified_date</code>
              column sat blank across the register.
            </p>

            <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
              <Finding value="214" label="bidders sharing one email address" />
              <Finding value="135" label="registered against a single PAN" />
              <Finding value="144" label="GSTINs failing their own checksum" />
              <Finding value="94" label="PANs inside a GSTIN not matching the registered PAN" />
              <Finding value="5.9%" label="of audited tenders accepted documentation shortfalls" />
            </dl>

            <p className="mt-8 max-w-2xl text-small text-text-muted">
              Every one of those defects is machine-detectable. The checksum failures need no API
              call at all — they are catchable offline, for free, with arithmetic.
            </p>
          </div>
        </section>

        {/* ---- Scrollytelling ---- */}
        <section className="mx-auto max-w-6xl px-4 py-16">
          <div className="mb-4 max-w-xl">
            <p className="font-mono text-caption uppercase tracking-[0.18em] text-accent">
              The pipeline
            </p>
            <h2 className="mt-2 text-h1 text-text-primary">
              Sixteen scattered records become one defensible decision.
            </h2>
          </div>
          <Scrollytelling />
        </section>

        {/* ---- The four ideas ---- */}
        <section className="border-t border-line">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <div className="max-w-xl">
              <p className="font-mono text-caption uppercase tracking-[0.18em] text-accent">
                What makes it defensible
              </p>
              <h2 className="mt-2 text-h1 text-text-primary">Four decisions, taken before any code.</h2>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-2">
              <Idea
                icon={ScanEye}
                title="Trust is graded, not binary"
                body="A fact from a signed DigiLocker pull and a fact scraped by OCR off a phone photograph are not the same fact. Every assertion carries a tier T0–T4, and the score is weighted by it. A bidder cannot reach a high score on unverifiable paper."
              />
              <Idea
                icon={Scale}
                title="The bar to fail is higher than the bar to pass"
                body="Only tier T0–T1 evidence can assert that a bidder has failed. An OCR-derived discrepancy raises a question for the officer; it never disqualifies anyone. This is what makes an AI tool safe to point at a small supplier's livelihood."
              />
              <Idea
                icon={Gauge}
                title="Compliance is evaluated as of the bid date"
                body="A GSTIN cancelled a week after bids closed must not retroactively disqualify anyone. Facts are stored bi-temporally — when a thing was true, and when we learned it — so a verdict is reproducible in front of an auditor years later."
              />
              <Idea
                icon={FileCheck2}
                title="It protects honest bidders too"
                body="GFR 2017 relieves micro and small enterprises of prior-turnover criteria. The entitlement engine applies relief the bidder forgot to claim. The same machinery that flags a forged certificate rescues an MSE who would have been rejected."
              />
            </div>
          </div>
        </section>

        {/* ---- Effort model ---- */}
        <section className="border-t border-line bg-surface/30">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center">
            <div>
              <p className="font-mono text-caption uppercase tracking-[0.18em] text-accent">
                Derived, not asserted
              </p>
              <h2 className="mt-2 text-h1 text-text-primary">
                Roughly 12,000 officer hours released a year, for one CPSE.
              </h2>
              <p className="mt-4 max-w-lg text-body text-text-muted">
                Every assumption is stated so you can substitute your own: 2,500 tenders, six
                responsive bidders each, fourteen verification surfaces per bidder, sixty officer
                minutes today against twelve with SATYAPAN. Disagree with any figure and the
                conclusion moves — which is more useful than a number you have to accept.
              </p>
              <Link
                href="/analytics#cycle-time"
                className="mt-6 inline-flex items-center gap-1.5 text-small text-accent hover:underline"
              >
                See the full model
                <ArrowRight aria-hidden className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="rounded-lg border border-line bg-surface p-4 shadow-card">
              <HeroTrend />
            </div>
          </div>
        </section>

        {/* ---- The honest part ---- */}
        <section className="border-t border-line">
          <div className="mx-auto max-w-3xl px-4 py-16">
            <p className="font-mono text-caption uppercase tracking-[0.18em] text-saffron">
              The honest part
            </p>
            <h2 className="mt-2 text-h2 text-text-primary">
              Four of the sixteen sources are reachable today. Twelve are not.
            </h2>
            <p className="mt-4 text-body text-text-secondary">
              They need a GSP licence, a DigiLocker partner registration or a ministry agreement
              that no student team can obtain. So we did not fake them. Every source is an adapter
              behind one interface with three runtime modes, and the twelve run in sandbox against
              mock portals that return the real response shapes — including their timeouts, their
              429s and their malformed dates.
            </p>
            <p className="mt-4 text-body text-text-secondary">
              Moving to production changes a base URL and a credential. It changes no code.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/sources"
                className="inline-flex items-center gap-2 rounded-sm border border-line-strong px-4 py-2 text-small text-text-secondary transition-colors duration-fast hover:bg-surface-2"
              >
                <Network aria-hidden className="h-4 w-4" />
                Source health
              </Link>
              <Link
                href="/audit"
                className="inline-flex items-center gap-2 rounded-sm border border-line-strong px-4 py-2 text-small text-text-secondary transition-colors duration-fast hover:bg-surface-2"
              >
                <Lock aria-hidden className="h-4 w-4" />
                Verify the ledger
              </Link>
            </div>
          </div>
        </section>

        {/* ---- Close ---- */}
        <section className="border-t border-line">
          <div className="mx-auto max-w-3xl px-4 py-20 text-center">
            <blockquote className="text-[clamp(1.25rem,3vw,1.75rem)] font-medium leading-snug tracking-tight text-text-primary">
              “We did not build a system that decides who wins a tender. We built a system that makes
              it impossible for a procurement officer to decide anything without the evidence in
              front of them — and impossible, three years later, to argue about what that evidence
              was.”
            </blockquote>
            <div className="mt-8">
              <MagneticLink
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-sm bg-accent px-5 py-2.5 text-small font-medium text-accent-fg shadow-md transition-colors duration-fast hover:bg-accent-hover"
              >
                Open the console
                <ArrowRight aria-hidden className="h-4 w-4" />
              </MagneticLink>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-small text-text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            SATYAPAN · SIH26100 · Ministry of Petroleum &amp; Natural Gas / CPCL
          </p>
          <p className="text-text-faint">
            Demonstration data. All figures are targets, not measured results.
          </p>
        </div>
      </footer>
    </div>
  );
}

function Finding({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <dt className="sr-only">{label}</dt>
      <dd>
        <span className="block font-mono text-[clamp(1.75rem,4vw,2.5rem)] font-semibold leading-none tracking-tight text-text-primary">
          {value}
        </span>
        <span className="mt-2 block text-small leading-snug text-text-muted">{label}</span>
      </dd>
    </div>
  );
}

function Idea({
  icon: Icon,
  title,
  body,
}: {
  icon: typeof ScanEye;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-lg border border-line bg-surface p-5 transition-colors duration-normal hover:border-line-strong">
      <Icon aria-hidden className="h-5 w-5 text-accent" />
      <h3 className="mt-3 text-h3 text-text-primary">{title}</h3>
      <p className="mt-2 text-small leading-relaxed text-text-muted">{body}</p>
    </div>
  );
}
