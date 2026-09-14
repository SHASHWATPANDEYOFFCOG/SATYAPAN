'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, Check, GitPullRequest, Sparkles, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/cards';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';

/**
 * Rule Studio.
 *
 * The most volatile part of this domain is procurement law, so it lives in
 * versioned, effective-dated data files rather than in application logic. A
 * statutory change is a pull request a policy officer can read, not a
 * deployment — and every rule carries the instrument it derives from, so the
 * officer's brief can quote the legal basis instead of asserting a requirement.
 *
 * The page is intentionally quiet and precise. A rule change must never feel
 * casual: it is governed, second-approved, and its activation is a ledger event.
 */

interface Rule {
  id: string;
  version: number;
  title: string;
  klass: string;
  instrument: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  state: 'ACTIVE' | 'PENDING_APPROVAL' | 'EXPIRING';
  yaml: string;
}

const RULES: Rule[] = [
  {
    id: 'STAT.MSME.UDYAM_VALID',
    version: 3,
    title: 'Udyam registration valid and claimed category matches the register',
    klass: 'MANDATORY_IF_CLAIMED',
    instrument: 'MSMED Act 2006; S.O. 2119(E) dated 26-06-2020',
    effectiveFrom: '2020-07-01',
    effectiveTo: null,
    state: 'ACTIVE',
    yaml: `id: STAT.MSME.UDYAM_VALID
version: 3
title: "Udyam registration valid and category claimed matches register"
authority:
  instrument: "MSMED Act 2006; MSME Notification S.O. 2119(E) dated 26-06-2020"
  gem_gtc_clause: "4.2"
effective: { from: "2020-07-01", to: null }
class: MANDATORY_IF_CLAIMED     # binds only if the bidder claims MSE benefit
applies_when: 'bid.claims.exists(c, c == "MSE_PREFERENCE")'
requires_facts:
  - { type: UDYAM_STATUS,   min_tier: T2 }
  - { type: UDYAM_CATEGORY, min_tier: T2 }
predicate: |
  facts.UDYAM_STATUS.value == "ACTIVE"
  && facts.UDYAM_CATEGORY.value == bid.claims_detail.mse_category
  && facts.UDYAM_STATUS.valid_from <= ctx.as_of
on_indeterminate: RAISE_EXCEPTION    # never auto-fail
hard_fail_min_tier: T1               # the asymmetry principle
weight: 8
explain:
  satisfied: "Udyam {{facts.UDYAM_STATUS.reg_no}} is ACTIVE and registered as
    {{facts.UDYAM_CATEGORY.value}}, matching the claimed category."
  not_satisfied: "Claimed {{bid.claims_detail.mse_category}} but the Udyam register
    records {{facts.UDYAM_CATEGORY.value}} as of {{ctx.as_of}}."
  indeterminate: "Udyam status could not be established: {{facts.UDYAM_STATUS.degraded_reason}}."`,
  },
  {
    id: 'ENTITLE.MSE.TURNOVER_RELIEF',
    version: 2,
    title: 'Prior-turnover and prior-experience relief for micro and small enterprises',
    klass: 'ENTITLEMENT',
    instrument: 'GFR 2017 & MSE procurement policy',
    effectiveFrom: '2017-03-08',
    effectiveTo: null,
    state: 'ACTIVE',
    yaml: `id: ENTITLE.MSE.TURNOVER_RELIEF
version: 2
class: ENTITLEMENT
authority:
  instrument: "GFR 2017 & MSE procurement policy"
effective: { from: "2017-03-08" }
applies_when: 'true'
requires_facts:
  - { type: UDYAM_STATUS, min_tier: T2 }
predicate: |
  facts.UDYAM_STATUS.value == "ACTIVE"
  && facts.UDYAM_CATEGORY.value in ["MICRO","SMALL"]
grants_exemption_from:
  - TENDER.FIN.PRIOR_TURNOVER
  - TENDER.EXP.PRIOR_EXPERIENCE
explain:
  satisfied: "Prior-turnover and prior-experience criteria are not applicable:
    bidder is a registered {{facts.UDYAM_CATEGORY.value}} enterprise and is
    entitled to relief. This relief was not claimed by the bidder."`,
  },
  {
    id: 'STAT.GST.ACTIVE',
    version: 4,
    title: 'GSTIN active as of the bid submission date',
    klass: 'MANDATORY_STATUTORY',
    instrument: 'GeM GTC clause 3.1; CGST Act 2017',
    effectiveFrom: '2024-04-01',
    effectiveTo: null,
    state: 'ACTIVE',
    yaml: `id: STAT.GST.ACTIVE
version: 4
class: MANDATORY_STATUTORY
authority:
  instrument: "GeM GTC clause 3.1; CGST Act 2017"
effective: { from: "2024-04-01", to: null }
requires_facts:
  - { type: GSTIN_STATUS, min_tier: T1 }
predicate: |
  facts.GSTIN_STATUS.value == "ACTIVE"
  && facts.GSTIN_STATUS.valid_from <= ctx.as_of
  && (facts.GSTIN_STATUS.valid_to == null
      || facts.GSTIN_STATUS.valid_to > ctx.as_of)
on_indeterminate: RAISE_EXCEPTION
hard_fail_min_tier: T1
weight: 10`,
  },
  {
    id: 'TENDER.MII.CLASS_I',
    version: 2,
    title: 'Class-I local supplier — local content at or above 50%',
    klass: 'SCORING',
    instrument: 'PPP-MII Order 2017 and revisions',
    effectiveFrom: '2020-09-16',
    effectiveTo: '2026-12-31',
    state: 'EXPIRING',
    yaml: `id: TENDER.MII.CLASS_I
version: 2
class: SCORING
authority:
  instrument: "PPP-MII Order 2017 and revisions"
effective: { from: "2020-09-16", to: "2026-12-31" }   # review required
requires_facts:
  - { type: LOCAL_CONTENT, min_tier: T4 }
predicate: 'facts.LOCAL_CONTENT.value >= 50'
on_indeterminate: RAISE_EXCEPTION
hard_fail_min_tier: T1
weight: 7`,
  },
];

const PROPOSALS = [
  {
    id: 'PROP-118',
    tender: 'GeM/2026/B/4472010',
    clause:
      '"Bidders must have executed at least two orders of similar catalyst handling services in the last three financial years, each not less than ₹1.5 crore."',
    proposed: 'TENDER.EXP.SIMILAR_ORDERS',
    confidence: 0.88,
  },
  {
    id: 'PROP-117',
    tender: 'GeM/2026/B/4471188',
    clause:
      '"The bidder shall hold a valid BIS licence for IS 4503 for the quoted tube bundle material."',
    proposed: 'TENDER.BIS.IS4503',
    confidence: 0.94,
  },
];

const STATE_TONE: Record<Rule['state'], string> = {
  ACTIVE: 'border-success-border bg-success-soft text-success',
  PENDING_APPROVAL: 'border-warning-border bg-warning-soft text-warning',
  EXPIRING: 'border-saffron-border bg-saffron-soft text-saffron',
};

export function RuleStudioPage() {
  const { toast } = useToast();
  const [selectedId, setSelectedId] = useState(RULES[0]!.id);
  const [handled, setHandled] = useState<Record<string, 'accepted' | 'rejected'>>({});

  const selected = useMemo(() => RULES.find((r) => r.id === selectedId)!, [selectedId]);
  const expiring = RULES.filter((r) => r.state === 'EXPIRING');

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Govern"
        title="Rule Studio"
        description="Eligibility lives here as versioned, effective-dated data — not in application logic. A statutory change is a reviewed pull request, and no rule takes effect without a second approver."
      />

      {expiring.length > 0 ? (
        <div className="flex items-start gap-2 rounded-md border border-saffron-border bg-saffron-soft px-3 py-2.5 text-small text-saffron">
          <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>{expiring.length} rule</strong> reaches its effective-to date within 120 days
            ({expiring.map((r) => r.id).join(', ')}). A rule with no review inside twelve months
            raises a governance alert — someone has to own this, or the system quietly applies stale
            law.
          </span>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        {/* Rule list */}
        <Card className="h-fit">
          <CardHeader title="Rule library" subtitle={`${RULES.length} of 312 shown`} />
          <CardBody className="space-y-1 pt-3">
            {RULES.map((rule) => (
              <button
                key={rule.id}
                type="button"
                onClick={() => setSelectedId(rule.id)}
                aria-pressed={rule.id === selectedId}
                className={cn(
                  'w-full rounded-sm border px-3 py-2 text-left transition-colors duration-fast',
                  rule.id === selectedId
                    ? 'border-accent-border bg-accent-soft'
                    : 'border-line hover:border-line-strong',
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="truncate font-mono text-caption text-text-primary">
                    {rule.id}
                  </span>
                  <span className="tabular ml-auto shrink-0 font-mono text-caption text-text-faint">
                    v{rule.version}
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-2 text-caption text-text-muted">{rule.title}</p>
                <span
                  className={cn(
                    'mt-1.5 inline-block rounded border px-1.5 py-0.5 text-caption uppercase tracking-wide',
                    STATE_TONE[rule.state],
                  )}
                >
                  {rule.state.toLowerCase().replace(/_/g, ' ')}
                </span>
              </button>
            ))}
          </CardBody>
        </Card>

        {/* Editor */}
        <div className="space-y-4">
          <Card>
            <CardHeader
              title={selected.id}
              subtitle={selected.title}
              action={
                <span className="font-mono text-caption text-text-faint">v{selected.version}</span>
              }
            />
            <CardBody className="space-y-3 pt-3">
              <dl className="grid gap-x-6 gap-y-2 text-small sm:grid-cols-2">
                <Field label="Class">{selected.klass}</Field>
                <Field label="Instrument">{selected.instrument}</Field>
                <Field label="Effective from">{selected.effectiveFrom}</Field>
                <Field label="Effective to">{selected.effectiveTo ?? 'open'}</Field>
              </dl>

              <div>
                <div className="flex items-center justify-between gap-2 rounded-t-sm border border-line bg-surface-2 px-3 py-1.5">
                  <span className="font-mono text-caption text-text-faint">
                    rules/{selected.klass === 'ENTITLEMENT' ? 'entitlement' : 'statutory'}/
                    {selected.id.toLowerCase().replace(/\./g, '_')}.crl.yaml
                  </span>
                  <span className="rounded border border-success-border bg-success-soft px-1.5 py-0.5 text-caption text-success">
                    CEL valid
                  </span>
                </div>
                <pre className="max-h-[420px] overflow-auto rounded-b-sm border border-t-0 border-line bg-bg/60 p-3 font-mono text-[11.5px] leading-relaxed text-text-secondary">
                  <code>{selected.yaml}</code>
                </pre>
              </div>

              <p className="text-small text-text-muted">
                Predicates are CEL — non-Turing-complete, no I/O, bounded evaluation time. That is
                what makes it safe to accept a rule from a policy officer who is not a programmer,
                and it is why <span className="font-mono text-caption">eval()</span> appears nowhere
                in this system.
              </p>

              <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() =>
                    toast({
                      tone: 'info',
                      title: 'Change proposed',
                      detail: `${selected.id} v${selected.version + 1} opened for second-approver review in Git.`,
                    })
                  }
                >
                  <GitPullRequest aria-hidden className="h-3.5 w-3.5" />
                  Propose change
                </Button>
                <p className="text-caption text-text-muted">
                  Activation requires a second approver and is itself a ledger event. Past tenders
                  keep evaluating under the version that applied to them.
                </p>
              </div>
            </CardBody>
          </Card>

          {/* LLM proposal queue — never auto-activated */}
          <Card className="border-ai-border/60">
            <CardHeader
              title={
                <span className="flex items-center gap-2">
                  <Sparkles aria-hidden className="h-4 w-4 text-ai" />
                  Clause extractor queue
                </span>
              }
              subtitle="model-proposed rules from tender text — none of these is active"
            />
            <CardBody className="space-y-2 pt-3">
              {PROPOSALS.map((proposal) => {
                const state = handled[proposal.id];
                return (
                  <div
                    key={proposal.id}
                    className={cn(
                      'rounded-sm border px-3 py-2',
                      state === 'accepted'
                        ? 'border-success-border bg-success-soft'
                        : state === 'rejected'
                          ? 'border-line opacity-60'
                          : 'border-line bg-surface-2/50',
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-caption text-text-faint">{proposal.id}</span>
                      <span className="font-mono text-caption text-text-secondary">
                        {proposal.tender}
                      </span>
                      <span className="tabular ml-auto font-mono text-caption text-text-faint">
                        confidence {proposal.confidence.toFixed(2)}
                      </span>
                    </div>
                    <p className="mt-1 text-small italic text-text-muted">{proposal.clause}</p>
                    <p className="mt-1 font-mono text-caption text-text-secondary">
                      → proposes {proposal.proposed}
                    </p>

                    {state ? (
                      <p className="mt-1.5 text-caption text-text-muted">
                        {state === 'accepted'
                          ? 'Confirmed by you and queued for second-approver review.'
                          : 'Rejected. The clause will be handled manually.'}
                      </p>
                    ) : (
                      <div className="mt-2 flex gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setHandled((c) => ({ ...c, [proposal.id]: 'accepted' }));
                            toast({
                              tone: 'success',
                              title: 'Proposal confirmed',
                              detail: 'Queued for second-approver review. Not yet active.',
                            });
                          }}
                        >
                          <Check aria-hidden className="h-3.5 w-3.5" />
                          Confirm
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setHandled((c) => ({ ...c, [proposal.id]: 'rejected' }))}
                        >
                          <X aria-hidden className="h-3.5 w-3.5" />
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}

              <p className="text-small text-text-muted">
                The model reads free-text Additional Terms &amp; Conditions and proposes a rule. It
                cannot activate one. A human confirms, a second human approves, and only then does
                it bind a bidder.
              </p>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-caption uppercase tracking-wider text-text-faint">{label}</dt>
      <dd className="mt-0.5 text-text-secondary">{children}</dd>
    </div>
  );
}
