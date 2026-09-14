'use client';

import Link from 'next/link';
import { TRUST_FACTOR, TIER_MEANING, canAssertFailure, type TrustTier } from '@/types/domain';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/cards';
import { TierBadge, OutcomeChip } from '@/components/domain/badges';

/**
 * Documentation.
 *
 * Written for the officer who has to justify a decision, not for a developer.
 * It explains the three things that most often get misread — what a trust tier
 * means, why a suspicious document is a question rather than a verdict, and
 * what coverage is actually measuring — because an officer who misreads those
 * will either over-trust the system or stop using it.
 */

const TIERS: TrustTier[] = ['T0', 'T1', 'T2', 'T3', 'T4'];

const SHORTCUTS = [
  { keys: '⌘K / Ctrl K', action: 'Open the command palette from anywhere' },
  { keys: '↑ ↓', action: 'Move through results' },
  { keys: '↵', action: 'Open the highlighted result' },
  { keys: 'Esc', action: 'Close the palette, a drawer or the evidence panel' },
  { keys: '← →', action: 'Move the crosshair along a focused chart' },
  { keys: 'Tab', action: 'Walk the whole triage-to-decision path without a mouse' },
];

export function HelpPage() {
  return (
    <div className="max-w-3xl space-y-5">
      <PageHeader
        eyebrow="Govern"
        title="How this works"
        description="Six short sections. The middle three are the ones worth reading before your first decision."
      />

      <Section id="how-it-works" title="How verification works">
        <p>
          When a tender&apos;s bids open, SATYAPAN compiles the tender&apos;s own eligibility clauses
          together with the statutory rules in force <em>on the bid submission date</em> into a
          requirement set. That set is frozen and hashed <em>before any bid content is read</em> —
          which is what proves, later, that the criteria were not reshaped around the bids received.
        </p>
        <p>
          Then it fans out across sixteen government sources, reads every uploaded page with a
          forensic pipeline, resolves each bidder to a single identity, evaluates every requirement,
          and assembles a dossier. Three minutes, against the one to three weeks technical
          evaluation takes today.
        </p>
        <p>
          What it does not do is decide. Every pass and fail comes from a deterministic rule engine
          over stored facts, and the qualification decision is yours — recorded with your identity,
          a reason code and the exact evidence set.
        </p>
      </Section>

      <Section id="trust-tiers" title="Trust tiers">
        <p>
          A fact proven by a digitally-signed DigiLocker pull and a fact read by OCR off a phone
          photograph are not the same fact. Every value in your dossier carries the tier of the
          evidence that established it, and that tier multiplies into the compliance score.
        </p>
        <div className="not-prose my-3 space-y-1.5">
          {TIERS.map((tier) => (
            <div
              key={tier}
              className="flex flex-wrap items-center gap-3 rounded-sm border border-line bg-surface-2/40 px-3 py-2"
            >
              <TierBadge tier={tier} />
              <span className="min-w-0 flex-1 text-small text-text-primary">
                {TIER_MEANING[tier]}
              </span>
              <span className="tabular font-mono text-caption text-text-faint">
                θ {TRUST_FACTOR[tier].toFixed(2)}
              </span>
              <span
                className={
                  canAssertFailure(tier)
                    ? 'rounded border border-danger-border bg-danger-soft px-1.5 py-0.5 text-caption text-danger'
                    : 'rounded border border-line px-1.5 py-0.5 text-caption text-text-muted'
                }
              >
                {canAssertFailure(tier) ? 'can assert failure' : 'raises an exception only'}
              </span>
            </div>
          ))}
        </div>
        <p className="text-small text-text-muted">
          A bidder cannot reach a high score on unverifiable paper, and that is deliberate: the
          score answers <em>how well was this proven</em>, not only <em>was this claimed</em>.
        </p>
      </Section>

      <Section id="asymmetry" title="The asymmetry principle">
        <p>
          The evidence bar to <strong>fail</strong> a bidder is strictly higher than the bar to
          <strong> pass one with a flag</strong>. Only tier T0 and T1 evidence — an authoritative
          API response or a cryptographically attested document — can assert that a requirement is
          unmet.
        </p>
        <p>
          Anything read off an uploaded document is tier T3 at best. When forensics flags a
          certificate, that becomes a ranked exception for you to resolve; it never disqualifies
          anyone on its own. An OCR misread on a poorly-scanned certificate should cost a small
          supplier a follow-up question, not a contract.
        </p>
        <p className="text-small text-text-muted">
          This is why the decision panel prints the tier next to the recommendation. If you see a
          tamper finding at T3 and the system still says &ldquo;review required&rdquo; rather than
          &ldquo;non-responsive&rdquo;, that is the principle working, not the system hedging.
        </p>
      </Section>

      <Section id="coverage" title="Reading coverage">
        <p>
          Coverage sits beside every compliance score and is never averaged into it, because the two
          answer different questions. The score says how much of what binds this bidder is met.
          Coverage says how much of it we were actually able to check.
        </p>
        <div className="not-prose my-3 grid gap-2 sm:grid-cols-2">
          <div className="rounded-sm border border-success-border bg-success-soft px-3 py-2">
            <p className="tabular font-mono text-h3 text-text-primary">91 <span className="text-small text-text-muted">/ coverage 98%</span></p>
            <p className="mt-1 text-small text-text-secondary">
              Nearly everything was checkable. This is a statement about the bidder.
            </p>
          </div>
          <div className="rounded-sm border border-warning-border bg-warning-soft px-3 py-2">
            <p className="tabular font-mono text-h3 text-text-primary">91 <span className="text-small text-text-muted">/ coverage 62%</span></p>
            <p className="mt-1 text-small text-text-secondary">
              Over a third could not be established. This is a statement about <em>us</em>, and the
              score is worth far less.
            </p>
          </div>
        </div>
        <p>
          Rule outcomes are four-valued for the same reason. <OutcomeChip outcome="INDETERMINATE" />{' '}
          means we could not establish something — usually a source that did not answer. It is never
          styled as a failure and never resolved against the bidder.{' '}
          <OutcomeChip outcome="NOT_APPLICABLE" /> is usually a <em>positive</em>: an entitlement
          removed the requirement, often one the bidder never claimed.
        </p>
      </Section>

      <Section id="defending" title="Defending a decision">
        <p>Three years from now, an auditor will ask four things. All four are already sealed.</p>
        <ol className="not-prose my-3 space-y-2">
          {[
            ['Were the criteria fixed before bids were opened?', 'The frozen requirement set with its hash, and the ledger timestamp of the freeze — which precedes the first bid-read event.'],
            ['What did the portal say on the evaluation date?', 'The stored raw payload, its hash, the server-side retrieval time and the tier. Retrieved from the vault, not reconstructed from memory.'],
            ['Why was this bidder qualified despite a flag?', 'Your override entry: identity, reason code, free-text justification, timestamp, and the exception it addressed.'],
            ['Would the same evidence produce the same result today?', 'The replay harness re-runs the engines against the archived evidence and the pinned rule version, and asserts bit-identity.'],
          ].map(([question, answer]) => (
            <li key={question} className="rounded-sm border border-line bg-surface-2/40 px-3 py-2">
              <p className="text-small font-medium text-text-primary">{question}</p>
              <p className="mt-0.5 text-small text-text-muted">{answer}</p>
            </li>
          ))}
        </ol>
        <p>
          The{' '}
          <Link href="/reports#defence-pack" className="text-accent hover:underline">
            Audit Defence Pack
          </Link>{' '}
          exports all of it as one signed bundle — the artefact a CPSE attaches to a CVC reply. You
          can verify the chain yourself on the{' '}
          <Link href="/audit" className="text-accent hover:underline">
            audit trail
          </Link>
          .
        </p>
      </Section>

      <Section id="shortcuts" title="Keyboard shortcuts">
        <p className="text-small text-text-muted">
          The entire triage-to-decision path is operable without a mouse. For someone processing
          dozens of bidders that is a throughput feature before it is an accessibility one.
        </p>
        <div className="not-prose mt-3 space-y-1">
          {SHORTCUTS.map((shortcut) => (
            <div
              key={shortcut.keys}
              className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-line px-3 py-1.5"
            >
              <span className="text-small text-text-secondary">{shortcut.action}</span>
              <kbd className="shrink-0 rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-caption text-text-muted">
                {shortcut.keys}
              </kbd>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20">
      <Card>
        <CardHeader title={title} />
        <CardBody className="space-y-3 pt-3 text-body leading-relaxed text-text-secondary">
          {children}
        </CardBody>
      </Card>
    </section>
  );
}
