'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  FileWarning,
  Gift,
  Play,
  RotateCcw,
  ScanLine,
} from 'lucide-react';
import { TRUST_FACTOR, type TrustTier } from '@/types/domain';
import { buildGstin, maskPan, validateGstin, validatePan } from '@/lib/identifiers';
import { cn } from '@/lib/cn';
import { inr, inrScale } from '@/lib/format';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/cards';
import { Button } from '@/components/ui/button';
import { AnimatedNumber, RadialGauge } from '@/components/charts/micro';
import { TierBadge } from '@/components/domain/badges';
import { useToast } from '@/components/ui/toast';

/**
 * The bidder pre-flight portal — the highest-leverage screen the officer never
 * sees.
 *
 * This is a different audience with a different scope: a supplier checking
 * their own paperwork, against their own data only, with no comparison to any
 * other bidder. It reads calmer and more guided than the officer's workbench
 * because its user is not a professional evaluator, and it is the one surface
 * where regional-language support matters most.
 *
 * The cheapest non-responsive bid to evaluate is the one that never gets
 * submitted. Moving gap-fixing upstream cuts officer workload at source and
 * cuts the rejection rate for small suppliers who fail on a technicality they
 * could have fixed in an afternoon.
 */

interface Requirement {
  id: string;
  label: string;
  weight: number;
  tier: TrustTier;
  /** Where this comes from, in plain words for a supplier. */
  source: string;
}

const BASE_REQUIREMENTS: Requirement[] = [
  { id: 'gst', label: 'GSTIN active and returns filed', weight: 10, tier: 'T1', source: 'GSTN' },
  { id: 'pan', label: 'PAN valid and name matches', weight: 9, tier: 'T1', source: 'Income Tax' },
  { id: 'debar', label: 'Not on any debarment registry', weight: 10, tier: 'T1', source: '6 registries' },
  { id: 'udyam', label: 'Udyam registration active', weight: 8, tier: 'T0', source: 'DigiLocker' },
  { id: 'turnover', label: 'Turnover meets the tender threshold', weight: 6, tier: 'T2', source: 'CA certificate' },
  { id: 'epfo', label: 'EPFO compliance', weight: 5, tier: 'T1', source: 'EPFO' },
  { id: 'local', label: 'Local content declaration', weight: 7, tier: 'T4', source: 'Self-declared' },
  { id: 'emd', label: 'EMD instrument authentic', weight: 6, tier: 'T1', source: 'Banking' },
];

const SCAN_QUALITY: Array<{ id: string; label: string; tier: TrustTier; note: string }> = [
  { id: 'digital', label: 'Downloaded PDF from the issuing portal', tier: 'T0', note: 'Issuer signature intact — the strongest evidence there is.' },
  { id: 'scanner', label: 'Flatbed scan, 300 dpi', tier: 'T2', note: 'Readable, and the QR usually still decodes.' },
  { id: 'phone', label: 'Phone photograph', tier: 'T3', note: 'Extraction confidence drops. Expect more questions.' },
  { id: 'poor', label: 'Poor phone photograph — skewed or shadowed', tier: 'T4', note: 'Likely to be read incorrectly or not at all.' },
];

export function PreflightPage() {
  const { toast } = useToast();

  // ---- Calculator inputs ----
  const [isMicro, setIsMicro] = useState(true);
  const [claimsRelief, setClaimsRelief] = useState(false);
  const [turnover, setTurnover] = useState(29_000_000);
  const [threshold] = useState(50_000_000);
  const [scan, setScan] = useState(SCAN_QUALITY[1]!.id);
  const [gstin, setGstin] = useState(buildGstin('33', 'AACFA9920R', '1'));
  const [gstinTouched, setGstinTouched] = useState(false);
  const [hasEpfo, setHasEpfo] = useState(true);
  const [hasLocalCert, setHasLocalCert] = useState(false);

  const scanTier = SCAN_QUALITY.find((s) => s.id === scan)!.tier;
  const gstinCheck = validateGstin(gstin.toUpperCase());

  /**
   * The real scoring formula, run live: CS = 100 × Σ(w·s·θ) / Σw over
   * applicable requirements. Nothing here is a mock-up of a score — it is the
   * same arithmetic the officer's dossier uses, so what the supplier sees is
   * what the officer will see.
   */
  const result = useMemo(() => {
    let numerator = 0;
    let denominator = 0;
    let determined = 0;
    const rows: Array<{ req: Requirement; outcome: string; tier: TrustTier; contribution: number }> = [];

    for (const req of BASE_REQUIREMENTS) {
      // Entitlement rules run BEFORE eligibility rules.
      if (req.id === 'turnover' && isMicro) {
        rows.push({ req, outcome: 'NOT_APPLICABLE', tier: req.tier, contribution: 0 });
        continue;
      }
      if (req.id === 'udyam' && !isMicro) {
        rows.push({ req, outcome: 'NOT_APPLICABLE', tier: req.tier, contribution: 0 });
        continue;
      }

      denominator += req.weight;

      let outcome = 'SATISFIED';
      let tier = req.tier;

      if (req.id === 'gst' && !gstinCheck.ok) outcome = 'NOT_SATISFIED';
      if (req.id === 'turnover' && turnover < threshold) outcome = 'NOT_SATISFIED';
      if (req.id === 'epfo' && !hasEpfo) outcome = 'INDETERMINATE';
      if (req.id === 'local') tier = hasLocalCert ? 'T2' : 'T4';
      // Anything read off an uploaded document inherits the scan quality.
      if (req.id === 'turnover' || req.id === 'local') {
        tier = TRUST_FACTOR[scanTier] < TRUST_FACTOR[tier] ? scanTier : tier;
      }

      if (outcome !== 'INDETERMINATE') determined += req.weight;
      const contribution = outcome === 'SATISFIED' ? req.weight * TRUST_FACTOR[tier] : 0;
      numerator += contribution;
      rows.push({ req, outcome, tier, contribution });
    }

    const score = denominator === 0 ? 0 : (100 * numerator) / denominator;
    const coverage = denominator === 0 ? 0 : (100 * determined) / denominator;
    const knockout = rows.some(
      (r) => r.outcome === 'NOT_SATISFIED' && (r.req.id === 'gst' || r.req.id === 'turnover'),
    );

    return {
      rows,
      score: Math.round(score * 10) / 10,
      coverage: Math.round(coverage * 10) / 10,
      knockout,
      reliefApplied: isMicro,
    };
  }, [isMicro, turnover, threshold, gstinCheck.ok, hasEpfo, hasLocalCert, scanTier]);

  // ---- Simulation ----
  const [simState, setSimState] = useState<'idle' | 'running' | 'done'>('idle');
  const [simStep, setSimStep] = useState(0);
  const timers = useRef<number[]>([]);

  const SIM_STEPS = [
    'Validating identifiers offline — checksums, entity codes, embedded PAN',
    'Querying the sources your identifiers unlock',
    'Reading your uploaded documents and checking authenticity',
    'Applying entitlements you are eligible for',
    'Evaluating the public eligibility criteria',
  ];

  const runSimulation = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    setSimState('running');
    setSimStep(0);

    SIM_STEPS.forEach((_, i) => {
      const id = window.setTimeout(() => {
        setSimStep(i + 1);
        if (i === SIM_STEPS.length - 1) {
          const done = window.setTimeout(() => setSimState('done'), 450);
          timers.current.push(done);
        }
      }, 620 * (i + 1));
      timers.current.push(id);
    });
  }, []);

  useEffect(
    () => () => {
      timers.current.forEach(window.clearTimeout);
    },
    [],
  );

  const gaps = result.rows.filter((r) => r.outcome !== 'SATISFIED' && r.outcome !== 'NOT_APPLICABLE');
  const weakTier = result.rows.filter(
    (r) => r.outcome === 'SATISFIED' && TRUST_FACTOR[r.tier] <= 0.7,
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        eyebrow="For bidders · आपूर्तिकर्ताओं के लिए"
        title="Check your compliance before you bid"
        description="The same verification a procurement officer would run — against your own data only. No comparison to other bidders, and nothing here is shared with any tender until you submit one."
      />

      {/* ---- Calculator ---- */}
      <Card>
        <CardHeader
          title="Compliance calculator"
          subtitle="every value updates live, using the same formula the officer's dossier uses"
        />
        <CardBody className="grid gap-6 pt-3 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="space-y-5">
            {/* Enterprise class */}
            <fieldset>
              <legend className="mb-2 text-small font-medium text-text-secondary">
                Your enterprise
              </legend>
              <div className="flex flex-wrap gap-2">
                <Toggle active={isMicro} onClick={() => setIsMicro(true)}>
                  Micro or Small (Udyam registered)
                </Toggle>
                <Toggle active={!isMicro} onClick={() => setIsMicro(false)}>
                  Medium or Large
                </Toggle>
              </div>
              {isMicro ? (
                <label className="mt-2 flex min-h-[44px] cursor-pointer items-center gap-2 text-small text-text-muted">
                  <input
                    type="checkbox"
                    checked={claimsRelief}
                    onChange={(e) => setClaimsRelief(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[var(--accent)]"
                  />
                  I claimed MSE relief in my bid
                </label>
              ) : null}
            </fieldset>

            {/* GSTIN with live offline validation */}
            <div>
              <label htmlFor="gstin" className="mb-1 block text-small font-medium text-text-secondary">
                GSTIN
              </label>
              <input
                id="gstin"
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                onBlur={() => setGstinTouched(true)}
                maxLength={15}
                aria-invalid={gstinTouched && !gstinCheck.ok}
                aria-describedby="gstin-help"
                className={cn(
                  'h-10 w-full rounded-sm border bg-surface px-3 font-mono text-small text-text-primary outline-none transition-colors duration-fast',
                  gstinTouched && !gstinCheck.ok ? 'border-danger' : 'border-line',
                )}
              />
              <p
                id="gstin-help"
                className={cn(
                  'mt-1 text-caption',
                  gstinCheck.ok ? 'text-success' : gstinTouched ? 'text-danger' : 'text-text-faint',
                )}
              >
                {gstinCheck.ok
                  ? `Checksum valid · embedded PAN ${maskPan(gstin.slice(2, 12))}${
                      validatePan(gstin.slice(2, 12)).ok ? ' · structure valid' : ''
                    }`
                  : (gstinCheck.reason ?? 'Enter your 15-character GSTIN')}
              </p>
              <p className="mt-1 text-caption text-text-muted">
                This check runs entirely in your browser — no network call. The CAG found 144
                bidders whose GSTIN failed exactly this arithmetic.
              </p>
            </div>

            {/* Turnover */}
            <div>
              <label htmlFor="turnover" className="mb-1 block text-small font-medium text-text-secondary">
                Annual turnover, last financial year
              </label>
              <input
                id="turnover"
                type="range"
                min={1_000_000}
                max={200_000_000}
                step={1_000_000}
                value={turnover}
                onChange={(e) => setTurnover(Number(e.target.value))}
                className="w-full accent-[var(--accent)]"
                aria-valuetext={inr(turnover)}
              />
              <div className="mt-1 flex items-baseline justify-between">
                <span className="tabular font-mono text-small text-text-primary">
                  {inr(turnover)}
                </span>
                <span className="text-caption text-text-muted">
                  tender threshold {inrScale(threshold)}
                </span>
              </div>
              {turnover < threshold ? (
                <p
                  className={cn(
                    'mt-1 flex items-start gap-1.5 text-caption',
                    isMicro ? 'text-success' : 'text-danger',
                  )}
                >
                  {isMicro ? (
                    <>
                      <Gift aria-hidden className="mt-0.5 h-3 w-3 shrink-0" />
                      Below the threshold — but as a registered Micro/Small enterprise you are
                      relieved of prior-turnover criteria under GFR 2017, whether or not you claim it.
                    </>
                  ) : (
                    <>
                      <AlertTriangle aria-hidden className="mt-0.5 h-3 w-3 shrink-0" />
                      Below the threshold and no relief applies to your enterprise class.
                    </>
                  )}
                </p>
              ) : null}
            </div>

            {/* Scan quality */}
            <fieldset>
              <legend className="mb-2 flex items-center gap-1.5 text-small font-medium text-text-secondary">
                <ScanLine aria-hidden className="h-3.5 w-3.5" />
                How you are uploading your certificates
              </legend>
              <div className="space-y-1">
                {SCAN_QUALITY.map((option) => (
                  <label
                    key={option.id}
                    className={cn(
                      'flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-sm border px-3 text-small transition-colors duration-fast',
                      scan === option.id
                        ? 'border-accent-border bg-accent-soft'
                        : 'border-line hover:border-line-strong',
                    )}
                  >
                    <input
                      type="radio"
                      name="scan"
                      checked={scan === option.id}
                      onChange={() => setScan(option.id)}
                      className="h-3.5 w-3.5 accent-[var(--accent)]"
                    />
                    <span className="flex-1 text-text-primary">{option.label}</span>
                    <TierBadge tier={option.tier} />
                  </label>
                ))}
              </div>
              <p className="mt-1.5 text-caption text-text-muted">
                {SCAN_QUALITY.find((s) => s.id === scan)!.note}
              </p>
            </fieldset>

            {/* Documents */}
            <fieldset>
              <legend className="mb-2 text-small font-medium text-text-secondary">
                What you have ready
              </legend>
              <div className="space-y-1">
                <Checkbox checked={hasEpfo} onChange={setHasEpfo}>
                  EPFO establishment code or a recent ECR challan
                </Checkbox>
                <Checkbox checked={hasLocalCert} onChange={setHasLocalCert}>
                  Local-content certificate from a cost accountant
                </Checkbox>
              </div>
            </fieldset>
          </div>

          {/* Live result */}
          <div className="space-y-3">
            <div className="rounded-md border border-line bg-surface-2/60 p-4 text-center">
              <RadialGauge
                value={result.score}
                label="Projected compliance score"
                sublabel="projected"
                color={result.knockout ? 'var(--danger)' : result.score >= 85 ? 'var(--success)' : 'var(--saffron)'}
              />
              <p className="mt-2 text-caption uppercase tracking-wider text-text-faint">Coverage</p>
              <AnimatedNumber
                value={result.coverage}
                decimals={1}
                suffix="%"
                className="text-h3 font-semibold text-text-primary"
              />
              <p className="mt-2 text-caption text-text-muted">
                Shown beside the score, never averaged into it.
              </p>
            </div>

            {result.knockout ? (
              <p className="rounded-sm border border-danger-border bg-danger-soft px-3 py-2 text-small text-danger">
                A mandatory requirement is unmet. Fix this before you submit — an officer cannot
                waive it.
              </p>
            ) : (
              <p className="rounded-sm border border-success-border bg-success-soft px-3 py-2 text-small text-success">
                No mandatory requirement is unmet on what you have entered.
              </p>
            )}

            {result.reliefApplied ? (
              <p className="flex items-start gap-1.5 rounded-sm border border-success-border bg-success-soft px-3 py-2 text-small text-success">
                <Gift aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {claimsRelief
                  ? 'MSE relief applied, as you claimed it.'
                  : 'MSE relief applied — you did not claim it, and you did not need to. SATYAPAN applies entitlements you are eligible for.'}
              </p>
            ) : null}
          </div>
        </CardBody>
      </Card>

      {/* ---- Simulation ---- */}
      <Card>
        <CardHeader
          title="Run the check"
          subtitle="the same pipeline an officer runs, scoped to your own data"
          action={
            simState === 'idle' ? (
              <Button variant="primary" size="sm" onClick={runSimulation}>
                <Play aria-hidden className="h-3.5 w-3.5" />
                Run pre-flight
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSimState('idle');
                  setSimStep(0);
                }}
              >
                <RotateCcw aria-hidden className="h-3.5 w-3.5" />
                Reset
              </Button>
            )
          }
        />
        <CardBody className="pt-3">
          {simState === 'idle' ? (
            <p className="text-small text-text-muted">
              Nothing is submitted and nothing is shared. This runs against the identifiers and
              answers you gave above.
            </p>
          ) : (
            <ol className="space-y-2">
              {SIM_STEPS.map((step, i) => {
                const done = simStep > i;
                const active = simStep === i;
                return (
                  <li
                    key={step}
                    className={cn(
                      'flex items-center gap-2.5 rounded-sm border px-3 py-2 text-small transition-colors duration-normal',
                      done
                        ? 'border-success-border bg-success-soft text-text-secondary'
                        : active
                          ? 'border-accent-border bg-accent-soft text-text-primary'
                          : 'border-line text-text-faint',
                    )}
                  >
                    <span aria-hidden className="shrink-0">
                      {done ? (
                        <Check className="h-3.5 w-3.5 text-success" />
                      ) : active ? (
                        <span className="block h-3.5 w-3.5 animate-pulse-soft rounded-full bg-accent" />
                      ) : (
                        <span className="block h-3.5 w-3.5 rounded-full border border-line-stronger" />
                      )}
                    </span>
                    {step}
                  </li>
                );
              })}
            </ol>
          )}

          {simState === 'done' ? (
            <div className="mt-4 space-y-4 border-t border-line pt-4">
              {/* What is missing, in plain language */}
              <section>
                <h3 className="mb-2 flex items-center gap-1.5 text-small font-medium text-text-primary">
                  <FileWarning aria-hidden className="h-3.5 w-3.5 text-saffron" />
                  What to fix before you bid
                </h3>
                {gaps.length === 0 && weakTier.length === 0 ? (
                  <p className="text-small text-success">
                    Nothing. Every requirement we could check is satisfied on strong evidence.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {gaps.map((gap) => (
                      <li
                        key={gap.req.id}
                        className="rounded-sm border border-warning-border bg-warning-soft px-3 py-2 text-small text-text-secondary"
                      >
                        <span className="font-medium text-text-primary">{gap.req.label}</span> —{' '}
                        {gap.outcome === 'INDETERMINATE'
                          ? `we could not establish this. Upload the document from ${gap.req.source}.`
                          : `this is currently unmet. Resolve it with ${gap.req.source} before submitting.`}
                      </li>
                    ))}
                    {weakTier.map((weak) => (
                      <li
                        key={`weak-${weak.req.id}`}
                        className="rounded-sm border border-line bg-surface-2 px-3 py-2 text-small text-text-muted"
                      >
                        <span className="font-medium text-text-secondary">{weak.req.label}</span> —
                        satisfied, but only at tier {weak.tier}. A clearer upload or a certified
                        document would raise this and your score with it.
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Compliance Passport */}
              <section className="rounded-md border border-accent-border bg-accent-soft p-3">
                <h3 className="flex items-center gap-1.5 text-small font-medium text-text-primary">
                  <BadgeCheck aria-hidden className="h-4 w-4 text-accent" />
                  Compliance Passport
                </h3>
                <p className="mt-1 text-small text-text-secondary">
                  A time-bound, verifiable credential recording what was established and how
                  strongly. Another CPSE can accept it without putting you through the same checks
                  again.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={result.knockout}
                    onClick={() =>
                      toast({
                        tone: 'success',
                        title: 'Compliance Passport issued',
                        detail: 'Valid 90 days. Verifiable by any participating CPSE.',
                      })
                    }
                  >
                    Issue passport
                  </Button>
                  {result.knockout ? (
                    <span className="text-caption text-text-muted">
                      Resolve the mandatory requirement above first.
                    </span>
                  ) : (
                    <span className="text-caption text-text-muted">Valid for 90 days</span>
                  )}
                </div>
              </section>
            </div>
          ) : null}
        </CardBody>
      </Card>
    </div>
  );
}

function Toggle({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'min-h-[44px] rounded-sm border px-3 text-small transition-colors duration-fast',
        active
          ? 'border-accent-border bg-accent-soft text-text-primary'
          : 'border-line text-text-muted hover:border-line-strong hover:text-text-primary',
      )}
    >
      {children}
    </button>
  );
}

function Checkbox({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-sm border border-line px-3 text-small text-text-secondary transition-colors duration-fast hover:border-line-strong">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-3.5 w-3.5 accent-[var(--accent)]"
      />
      {children}
    </label>
  );
}
