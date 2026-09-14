'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Boxes, FlaskConical, GitBranch, ShieldQuestion, Sigma } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/cards';
import { BarDistribution } from '@/components/charts/micro';
import { Tooltip } from '@/components/ui/tooltip';

/**
 * Intelligence: what the system actually understands.
 *
 * This page exists to answer the academic and the auditor at once — where is
 * the learning, and can you explain any single output. Its composition is a
 * registry, not a dashboard: read-only, aggregate, no tender-specific data.
 * The per-tender graph lives behind an escalation on the Relationship
 * Explorer, because browsing relationships between named businesses is exactly
 * the speculative use this product refuses to make easy.
 */

const RISK_FAMILIES = [
  {
    id: 'document',
    label: 'Document integrity',
    weight: 'high',
    value: 34,
    examples:
      'Tamper-detector fusion score; a missing signature on a document type normally issued signed; metadata contradicting the stated issue date.',
  },
  {
    id: 'relationship',
    label: 'Relationship anomalies',
    weight: 'high',
    value: 27,
    examples:
      'Membership of a strong-edge community; a shared EMD bank account with a co-bidder; director overlap with a debarred entity.',
  },
  {
    id: 'debarment',
    label: 'Debarment proximity',
    weight: 'high',
    value: 14,
    examples:
      'Not debarred directly, but a director or registered address matches a debarred firm; a near-name match below the linkage threshold.',
  },
  {
    id: 'distress',
    label: 'Corporate distress',
    weight: 'moderate',
    value: 11,
    examples:
      'MCA status other than Active; charges registered and unsatisfied; a recent change of registered office alongside a new GSTIN.',
  },
  {
    id: 'filing',
    label: 'Filing irregularity',
    weight: 'moderate',
    value: 9,
    examples:
      'Gaps in GST return filing; EPFO contributions inconsistent with the manpower claimed in the technical bid.',
  },
  {
    id: 'internal',
    label: 'Internal inconsistency',
    weight: 'moderate',
    value: 5,
    examples:
      'The same turnover figure differing across the CA certificate, the ITR and the balance sheet in one package.',
  },
];

const DETECTORS = [
  { id: 1, label: 'PDF structure anomaly', detail: 'Incremental updates, xref rebuilds, orphan objects', learned: true },
  { id: 2, label: 'Error-level analysis', detail: 'Recompression residual localises edited regions', learned: true },
  { id: 3, label: 'Quantisation inconsistency', detail: 'Mixed JPEG tables indicate spliced content', learned: true },
  { id: 4, label: 'Font & typography break', detail: 'Embedded-font subset changes, kerning discontinuity', learned: true },
  { id: 5, label: 'Metadata contradiction', detail: 'Producer, ModDate and XMP against the stated issue date', learned: true },
  { id: 6, label: 'Copy-move / clone', detail: 'Keypoint matching finds duplicated seals', learned: true },
  {
    id: 7,
    label: 'Signature & QR validation',
    detail: 'Deterministic, cheap and conclusive — no model, no false positives',
    learned: false,
  },
];

const SCREENS = [
  { id: 'cv', label: 'Coefficient of variation', detail: 'Very low dispersion across repeated tenders with the same participants.' },
  { id: 'rd', label: 'Relative distance', detail: 'A large gap between the winner and a tightly-clustered pack, consistent with cover bidding.' },
  { id: 'kurt', label: 'Kurtosis & normalised skew', detail: 'Cartel-affected distributions tend to be more peaked and asymmetric.' },
  { id: 'rot', label: 'Bid rotation', detail: 'The same firms alternating the winning position more regularly than chance.' },
  { id: 'part', label: 'Participation pattern', detail: 'Firms that always bid together and never against each other separately.' },
];

const MODELS = [
  { id: 'clf', name: 'layoutlmv3-doc-classify', version: '2026.09.1', task: 'Document classification (~30 classes)', metric: 'macro-F1 0.95', pinned: true },
  { id: 'kie', name: 'layoutlmv3-kie', version: '2026.09.1', task: 'Key-information extraction', metric: 'field-F1 0.92', pinned: true },
  { id: 'forensics', name: 'netra-forensic-fusion', version: '2026.08.3', task: 'Tamper fusion over 7 detectors', metric: 'recall@5%FPR 0.90', pinned: true },
  { id: 'linkage', name: 'splink-fellegi-sunter', version: '2026.07.2', task: 'Probabilistic record linkage', metric: 'pairwise precision 0.97', pinned: true },
  { id: 'risk', name: 'lightgbm-integrity-risk', version: '2026.09.0', task: 'Calibrated integrity risk + SHAP', metric: 'AUC-PR 0.85 · Brier 0.09', pinned: true },
];

export function IntelligencePage() {
  const [family, setFamily] = useState<string>(RISK_FAMILIES[0]!.id);
  const activeFamily = RISK_FAMILIES.find((f) => f.id === family) ?? RISK_FAMILIES[0]!;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Understand"
        title="Intelligence"
        description="What the system understands, and how any single output can be explained. Read-only and aggregate — nothing on this page names a bidder."
      />

      {/* ---- Risk families ---- */}
      <section id="risk-families" className="scroll-mt-20 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader
            title="Risk signal families"
            subtitle="contribution to the integrity score, aggregate across all runs"
          />
          <CardBody className="pt-3">
            <div className="space-y-1.5">
              {RISK_FAMILIES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFamily(f.id)}
                  aria-pressed={family === f.id}
                  className={cn(
                    'w-full rounded-sm border px-3 py-2 text-left transition-colors duration-fast',
                    family === f.id
                      ? 'border-accent-border bg-accent-soft'
                      : 'border-line hover:border-line-strong',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-small font-medium text-text-primary">{f.label}</span>
                    <span
                      className={cn(
                        'rounded border px-1.5 py-0.5 text-caption uppercase tracking-wide',
                        f.weight === 'high'
                          ? 'border-danger-border bg-danger-soft text-danger'
                          : 'border-warning-border bg-warning-soft text-warning',
                      )}
                    >
                      {f.weight}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full rounded-full bg-accent transition-[width] duration-emphasis ease-enter"
                      style={{ width: `${f.value * 2.6}%` }}
                    />
                  </div>
                </button>
              ))}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={activeFamily.label} subtitle="what feeds this family" />
          <CardBody className="space-y-3 pt-3">
            <p className="text-small text-text-secondary">{activeFamily.examples}</p>
            <p className="rounded-sm border border-info-border bg-info-soft px-3 py-2 text-small text-info">
              Every one of these feeds the <strong>risk</strong> axis only. None of them touches a
              compliance score — a relationship signal that quietly reduced a bidder&apos;s
              compliance would be an accusation dressed as arithmetic.
            </p>
            <p className="text-small text-text-muted">
              The risk model is a gradient-boosted tree ensemble, deliberately not a neural network:
              the feature set is small and tabular, labelled data will be scarce for years, trees
              handle missing features natively — which matters enormously when a source is
              unreachable — and SHAP gives exact per-prediction attributions an auditor can read.
            </p>
          </CardBody>
        </Card>
      </section>

      {/* ---- Forensics ---- */}
      <section id="forensics" className="scroll-mt-20">
        <Card>
          <CardHeader
            title="Forensic detectors"
            subtitle="seven independent detectors, one calibrated fusion — never a simple OR"
            action={
              <Tooltip content="Any single detector has a high false-positive rate on legitimate documents. A certificate signed, printed, stamped and re-scanned trips error-level analysis honestly.">
                <span className="rounded border border-line px-1.5 py-0.5 text-caption uppercase tracking-wide text-text-faint">
                  why fusion
                </span>
              </Tooltip>
            }
          />
          <CardBody className="pt-3">
            <ol className="grid gap-2 sm:grid-cols-2">
              {DETECTORS.map((d) => (
                <li
                  key={d.id}
                  className={cn(
                    'rounded-sm border px-3 py-2',
                    d.learned ? 'border-line bg-surface-2/50' : 'border-success-border bg-success-soft',
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span className="tabular font-mono text-caption text-text-faint">{d.id}</span>
                    <span className="text-small font-medium text-text-primary">{d.label}</span>
                    {!d.learned ? (
                      <span className="ml-auto rounded border border-success-border px-1.5 py-0.5 text-caption uppercase tracking-wide text-success">
                        cryptographic
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-small text-text-muted">{d.detail}</p>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-small text-text-muted">
              Detector 7 is the one that changes the economics. Most certificates issued by Indian
              government portals since 2021 carry a QR code or a PKCS#7 signature, and validating
              those is deterministic and conclusive. A system that reaches for machine learning
              before checking whether the document is digitally signed has misunderstood the problem.
            </p>
          </CardBody>
        </Card>
      </section>

      {/* ---- Collusion screens ---- */}
      <section id="collusion" className="scroll-mt-20 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
        <Card>
          <CardHeader
            title="Collusion screens"
            subtitle="recognised statistics from the competition-economics literature — indicators, never findings"
          />
          <CardBody className="space-y-2 pt-3">
            {SCREENS.map((s) => (
              <div key={s.id} className="rounded-sm border border-line bg-surface-2/50 px-3 py-2">
                <p className="text-small font-medium text-text-primary">{s.label}</p>
                <p className="mt-0.5 text-small text-text-muted">{s.detail}</p>
              </div>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Entity resolution" subtitle="Fellegi–Sunter, tuned for Indian records" />
          <CardBody className="space-y-3 pt-3" id="entity">
            <BarDistribution
              label="Comparison field information weight"
              rows={[
                { id: 'pan', label: 'PAN / GSTIN / CIN exact', value: 92, color: 'var(--series-1)' },
                { id: 'din', label: 'Director DIN', value: 78, color: 'var(--series-2)' },
                { id: 'name', label: 'Legal name (Jaro-Winkler)', value: 41, color: 'var(--series-4)' },
                { id: 'addr', label: 'Address components', value: 28, color: 'var(--series-6)' },
                { id: 'pin', label: 'Pincode alone', value: 6, color: 'var(--series-3)' },
              ]}
              formatValue={(v) => `${v.toFixed(0)}`}
            />
            <p className="text-small text-text-muted">
              A PAN agreement is worth more than every fuzzy field combined. Name normalisation has
              to canonicalise <span className="font-mono text-caption">Pvt Ltd / Private Limited / (P) Ltd</span>{' '}
              before comparison, and person names use an Indic-aware phonetic encoder — standard
              Soundex is built for English phonology and mishandles Krishnan/Krishnann and
              Reddy/Reddi.
            </p>
            <p className="text-small text-text-muted">
              A link is a stored, scored, reversible assertion — never a destructive merge. A wrong
              link has to be undoable without data loss in a system that makes claims about real
              businesses.
            </p>
          </CardBody>
        </Card>
      </section>

      {/* ---- Model registry ---- */}
      <section id="registry" className="scroll-mt-20">
        <Card>
          <CardHeader
            title="Model registry"
            subtitle="every model pinned by version; a model change is a ledger event"
          />
          <CardBody className="pt-3">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-small">
                <caption className="sr-only">Pinned model versions and their reported metrics.</caption>
                <thead>
                  <tr className="border-b border-line text-left">
                    <th scope="col" className="px-3 py-2 text-caption uppercase tracking-wider text-text-faint">Model</th>
                    <th scope="col" className="px-3 py-2 text-caption uppercase tracking-wider text-text-faint">Version</th>
                    <th scope="col" className="px-3 py-2 text-caption uppercase tracking-wider text-text-faint">Task</th>
                    <th scope="col" className="px-3 py-2 text-caption uppercase tracking-wider text-text-faint">Reported</th>
                  </tr>
                </thead>
                <tbody>
                  {MODELS.map((m) => (
                    <tr key={m.id} className="border-b border-line last:border-0">
                      <td className="px-3 py-2 font-mono text-caption text-text-primary">{m.name}</td>
                      <td className="px-3 py-2 font-mono text-caption text-text-secondary">{m.version}</td>
                      <td className="px-3 py-2 text-text-muted">{m.task}</td>
                      <td className="px-3 py-2 font-mono text-caption text-text-secondary">{m.metric}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <Fact icon={FlaskConical} title="Measured against what">
                A synthetic corpus we generate ourselves, because no public labelled corpus of
                Indian bid documents exists. Figures are targets and are reported per document type
                and per attack type, never as a single headline.
              </Fact>
              <Fact icon={GitBranch} title="Change control">
                Past decisions are never re-scored silently by a new model. Re-evaluation is always
                an explicit, recorded act.
              </Fact>
              <Fact icon={ShieldQuestion} title="Where the model may act">
                Exactly three places: proposing a rule from tender text for a human to confirm,
                composing the officer&apos;s brief from rule-authored strings, and writing the
                dual-advocate arguments. Never in the decision path.
              </Fact>
            </div>

            <p className="mt-4 flex items-start gap-2 text-small text-text-muted">
              <Sigma aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Every pass and fail is produced by deterministic rule evaluation over stored facts.
              Deleting the language model entirely changes the prose and changes no decision —{' '}
              <Link href="/help#asymmetry" className="text-accent hover:underline">
                which is the point
              </Link>
              .
            </p>
          </CardBody>
        </Card>
      </section>
    </div>
  );
}

function Fact({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Boxes;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-sm border border-line bg-surface-2/50 p-3">
      <div className="flex items-center gap-2">
        <Icon aria-hidden className="h-3.5 w-3.5 text-accent" />
        <p className="text-small font-medium text-text-primary">{title}</p>
      </div>
      <p className="mt-1 text-small text-text-muted">{children}</p>
    </div>
  );
}
