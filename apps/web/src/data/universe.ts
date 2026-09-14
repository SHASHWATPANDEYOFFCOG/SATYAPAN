/**
 * The seeded SATYAPAN demo universe.
 *
 * Everything here is fabricated, deterministic and internally consistent:
 * identifiers carry correct check digits, the turnover on a certificate and
 * the turnover on the matching ITR really are one digit apart, and the
 * relationship graph contains both genuine links and coincidental-attribute
 * hard negatives so the cluster view can be shown to be discriminating rather
 * than merely accusing.
 *
 * The centrepiece is the tender from the design dossier — GeM/2026/B/4471299,
 * centrifugal pumps for CPCL Manali — because the flagship screens have to be
 * convincing the moment they load.
 *
 * INVARIANT: no assertion in this file may carry an empty `fact_ids`. The test
 * in universe.test.ts walks every dossier and fails the build if one does.
 */

import type {
  Assertion,
  BidderSummary,
  ComplianceScore,
  CrossDocCheck,
  Dossier,
  EvidenceRef,
  Exception,
  ExtractedField,
  Fact,
  Flag,
  ForensicReport,
  LedgerEntry,
  ReasonCode,
  RelationshipGraph,
  RiskAssessment,
  SatyapanDocument,
  SourceHealth,
  Tender,
  TrustTier,
  VerificationRun,
} from '@/types/domain';
import { TRUST_FACTOR } from '@/types/domain';
import { buildGstin, maskPan } from '@/lib/identifiers';
import { demoDigest, rng } from '@/lib/seed';

const SEED = 26100;

export const DEMO_TENDER_ID = 'TND-4471299';
export const DEMO_RUN_ID = 'RUN-4471299-01';
export const OFFICER = 'R. Menon';

/** Bids opened 14 Sep 2026; compliance is evaluated as of this instant. */
export const AS_OF = '2026-09-14T10:30:00+05:30';
const RETRIEVED = '2026-09-14T10:42:11+05:30';

/* ------------------------------------------------------------------ */
/* Builders                                                            */
/* ------------------------------------------------------------------ */

let factCounter = 0;

function evidence(
  sourceId: string,
  tier: TrustTier,
  rung: EvidenceRef['rung'],
  adapter: string,
  salt: string,
  degradedReason?: string,
): EvidenceRef {
  return {
    evidence_uri: `vault://evidence/${sourceId}/${demoDigest(salt).slice(0, 16)}`,
    evidence_sha256: demoDigest(`${sourceId}:${salt}`),
    retrieved_at: RETRIEVED,
    source_id: sourceId,
    adapter,
    rung,
    tier,
    degraded_reason: degradedReason ?? null,
  };
}

function fact(input: {
  type: string;
  display: string;
  tier: TrustTier;
  sourceId: string;
  rung?: EvidenceRef['rung'];
  adapter?: string;
  validFrom?: string;
  validTo?: string | null;
  confidence?: number;
  fieldId?: string;
  degradedReason?: string;
}): Fact {
  factCounter += 1;
  const id = `FCT-${String(factCounter).padStart(5, '0')}`;
  return {
    fact_id: id,
    fact_type: input.type,
    value_display: input.display,
    valid_from: input.validFrom ?? '2024-04-01T00:00:00+05:30',
    valid_to: input.validTo ?? null,
    confidence: input.confidence ?? 1,
    field_id: input.fieldId ?? null,
    evidence: evidence(
      input.sourceId,
      input.tier,
      input.rung ?? 1,
      input.adapter ?? `${input.sourceId}@1.4`,
      `${id}:${input.type}`,
      input.degradedReason,
    ),
  };
}

let assertionCounter = 0;

function assertion(input: {
  claim: string;
  outcome: Assertion['outcome'];
  ruleId: string;
  ruleVersion?: number;
  requirementClass: Assertion['requirement_class'];
  weight: number;
  facts: Fact[];
  explanation: string;
  authority?: string;
  exemption?: Assertion['exemption'];
  indeterminateReason?: string;
  knockOut?: boolean;
}): Assertion {
  assertionCounter += 1;
  const { facts } = input;
  if (facts.length === 0) {
    // The contract violation the whole product is built to prevent.
    throw new Error(`assertion "${input.claim}" has no facts behind it`);
  }
  const head = facts[0]!;
  const ids = facts.map((f) => f.fact_id) as [string, ...string[]];
  const uris = facts.map((f) => f.evidence.evidence_uri) as [string, ...string[]];
  const hashes = facts.map((f) => f.evidence.evidence_sha256) as [string, ...string[]];
  // The assertion carries the weakest tier among its supporting facts: a claim
  // is only as well established as its shakiest piece of evidence.
  const weakest = facts.reduce<TrustTier>(
    (acc, f) => (TRUST_FACTOR[f.evidence.tier] < TRUST_FACTOR[acc] ? f.evidence.tier : acc),
    'T0',
  );
  return {
    assertion_id: `ASR-${String(assertionCounter).padStart(5, '0')}`,
    claim: input.claim,
    outcome: input.outcome,
    rule_id: input.ruleId,
    rule_version: input.ruleVersion ?? 1,
    requirement_class: input.requirementClass,
    weight: input.weight,
    fact_ids: ids,
    tier: weakest,
    evidence_uris: uris,
    evidence_hashes: hashes,
    retrieved_at: head.evidence.retrieved_at,
    authority: input.authority ?? null,
    explanation: input.explanation,
    exemption: input.exemption ?? null,
    indeterminate_reason: input.indeterminateReason ?? null,
    knock_out: input.knockOut ?? false,
  };
}

/**
 * The compliance score, computed from the assertions rather than asserted.
 * CS = 100 × Σ(w·s·θ·ρ) / Σw over applicable requirements. NOT_APPLICABLE
 * leaves the denominator entirely; INDETERMINATE stays in it and contributes
 * nothing to the numerator, which is exactly what coverage then reports.
 */
function scoreFrom(assertions: Assertion[], recency: Record<string, number> = {}): ComplianceScore {
  let numerator = 0;
  let denominator = 0;
  let determined = 0;
  for (const a of assertions) {
    if (a.outcome === 'NOT_APPLICABLE') continue;
    // Integrity findings never touch the compliance score. Bidder
    // independence is a question for the risk axis and for a vigilance
    // officer; folding it in here would let a relationship signal quietly
    // reduce a bidder's compliance, which is exactly what DRISHTI must not do.
    if (a.requirement_class === 'INFORMATIONAL') continue;
    denominator += a.weight;
    if (a.outcome !== 'INDETERMINATE') determined += a.weight;
    if (a.outcome === 'SATISFIED') {
      const rho = recency[a.rule_id] ?? 1;
      numerator += a.weight * TRUST_FACTOR[a.tier] * rho;
    }
  }
  const score = denominator === 0 ? 0 : (100 * numerator) / denominator;
  const coverage = denominator === 0 ? 0 : (100 * determined) / denominator;
  // T3-derived facts carry calibrated uncertainty; the band is the 5th–95th
  // percentile of the Monte-Carlo the backend runs over those confidences.
  const t3Weight = assertions
    .filter((a) => a.tier === 'T3' && a.outcome !== 'NOT_APPLICABLE')
    .reduce((s, a) => s + a.weight, 0);
  const spread = denominator === 0 ? 0 : (t3Weight / denominator) * 9;
  return {
    score: round1(score),
    coverage: round1(coverage),
    interval: [round1(Math.max(0, score - spread)), round1(Math.min(100, score + spread))],
    numerator: round1(numerator),
    denominator,
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/* ------------------------------------------------------------------ */
/* Documents and forensics                                             */
/* ------------------------------------------------------------------ */

function doc(input: {
  id: string;
  bidder: string;
  label: string;
  type: string;
  pages: number;
  bornDigital: boolean;
  issuedOn?: string;
}): SatyapanDocument {
  return {
    doc_id: input.id,
    bidder_id: input.bidder,
    label: input.label,
    doc_type: input.type,
    pages: input.pages,
    file_uri: null, // demo mode renders a facsimile; live mode carries a real URI
    issued_on: input.issuedOn ?? null,
    born_digital: input.bornDigital,
  };
}

/* ------------------------------------------------------------------ */
/* The centrepiece tender                                              */
/* ------------------------------------------------------------------ */

interface BuiltBidder {
  summary: BidderSummary;
  dossier: Dossier;
}

function buildHydroflow(): BuiltBidder {
  const id = 'BDR-HYDROFLOW';
  const pan = 'AAFCH2891K';
  const gstin = buildGstin('33', pan, '1');

  const gstinCancelled = fact({
    type: 'GSTIN_STATUS',
    display: 'CANCELLED',
    tier: 'T1',
    sourceId: 'gstn',
    validFrom: '2026-08-02T00:00:00+05:30',
  });
  const gstinIdentity = fact({
    type: 'GSTIN_IDENTITY',
    display: gstin,
    tier: 'T1',
    sourceId: 'gstn',
  });
  const udyamAbsent = fact({
    type: 'UDYAM_STATUS',
    display: 'NOT FOUND on the Udyam register',
    tier: 'T1',
    sourceId: 'udyam',
  });
  const panFact = fact({ type: 'PAN_STATUS', display: 'VALID · name matches', tier: 'T1', sourceId: 'pan' });
  const debarment = fact({
    type: 'DEBARMENT',
    display: 'Not present on any of 6 registries',
    tier: 'T1',
    sourceId: 'debarment',
  });
  const mca = fact({ type: 'MCA_STATUS', display: 'Active', tier: 'T1', sourceId: 'mca21' });
  const turnover = fact({
    type: 'TURNOVER_FY',
    display: '₹18,40,00,000',
    tier: 'T2',
    sourceId: 'doc',
    rung: 3,
  });
  const dsc = fact({ type: 'DSC_VALID', display: 'Valid · expires 2027-03-31', tier: 'T1', sourceId: 'gem' });
  // A lapsed registration leaves filing gaps everywhere downstream. These are
  // not padding: they are what the officer would actually find.
  const gstReturns = fact({
    type: 'GST_RETURNS',
    display: 'No returns filed after Jul 2026',
    tier: 'T1',
    sourceId: 'gstn',
  });
  const epfo = fact({
    type: 'EPFO_STATUS',
    display: 'could not be established',
    tier: 'T4',
    sourceId: 'epfo',
    rung: 5,
    degradedReason: 'EPFO establishment API degraded and no ECR challan was supplied',
  });
  const esic = fact({
    type: 'ESIC_STATUS',
    display: 'could not be established',
    tier: 'T4',
    sourceId: 'esic',
    rung: 5,
    degradedReason: 'ESIC unreachable since 09:14 IST; human task queued',
  });
  const localContent = fact({
    type: 'LOCAL_CONTENT',
    display: 'not established',
    tier: 'T4',
    sourceId: 'doc',
    rung: 5,
    degradedReason: 'No local-content certificate was uploaded with the bid',
  });
  const oem = fact({
    type: 'OEM_AUTH',
    display: 'not established',
    tier: 'T4',
    sourceId: 'oem',
    rung: 5,
    degradedReason: 'OEM authorisation letter absent from the bid package',
  });

  const assertions: Assertion[] = [
    assertion({
      claim: 'GSTIN is active as of the bid submission date',
      outcome: 'NOT_SATISFIED',
      ruleId: 'STAT.GST.ACTIVE',
      ruleVersion: 4,
      requirementClass: 'MANDATORY_STATUTORY',
      weight: 10,
      facts: [gstinCancelled, gstinIdentity],
      authority: 'GeM GTC clause 3.1; CGST Act 2017',
      explanation:
        'GSTIN registration was cancelled on 02 Aug 2026, which precedes the bid submission date of 14 Sep 2026. The registration was therefore not active when the bid was made.',
      knockOut: true,
    }),
    assertion({
      claim: 'Udyam registration is valid and the claimed category matches the register',
      outcome: 'NOT_SATISFIED',
      ruleId: 'STAT.MSME.UDYAM_VALID',
      ruleVersion: 3,
      requirementClass: 'MANDATORY_IF_CLAIMED',
      weight: 8,
      facts: [udyamAbsent],
      authority: 'MSMED Act 2006; S.O. 2119(E) dated 26-06-2020',
      explanation:
        'The bidder claimed MSE preference, but no active Udyam registration was found against the registered PAN on the Udyam register as of 14 Sep 2026.',
      knockOut: true,
    }),
    assertion({
      claim: 'PAN is valid and the registered name matches',
      outcome: 'SATISFIED',
      ruleId: 'STAT.PAN.VALID',
      requirementClass: 'MANDATORY_STATUTORY',
      weight: 9,
      facts: [panFact],
      explanation: 'PAN verified against the Income Tax entity verification service; name matches the bid.',
    }),
    assertion({
      claim: 'Not present on any debarment registry',
      outcome: 'SATISFIED',
      ruleId: 'STAT.DEBAR.NONE',
      requirementClass: 'MANDATORY_STATUTORY',
      weight: 10,
      facts: [debarment],
      explanation:
        'Checked against 6 registries including the GeM caution list and CPPP debarment entries. No direct, director-level or address-level match.',
    }),
    assertion({
      claim: 'Company status with MCA is Active',
      outcome: 'SATISFIED',
      ruleId: 'STAT.MCA.ACTIVE',
      requirementClass: 'MANDATORY_STATUTORY',
      weight: 7,
      facts: [mca],
      explanation: 'MCA21 master data reports company status Active with no strike-off proceedings.',
    }),
    assertion({
      claim: 'Annual turnover meets the tender threshold of ₹5,00,00,000',
      outcome: 'SATISFIED',
      ruleId: 'TENDER.FIN.PRIOR_TURNOVER',
      requirementClass: 'MANDATORY_TENDER',
      weight: 6,
      facts: [turnover],
      explanation: 'Turnover certificate carries a valid PKCS#7 signature from the certifying chartered accountant.',
    }),
    assertion({
      claim: 'Authorised signatory holds a valid DSC',
      outcome: 'SATISFIED',
      ruleId: 'TENDER.SIG.DSC_VALID',
      requirementClass: 'SCORING',
      weight: 5,
      facts: [dsc],
      explanation: 'The digital signature on the bid submission validates against a recognised certifying authority.',
    }),
    assertion({
      claim: 'GST returns filed for the preceding six months',
      outcome: 'NOT_SATISFIED',
      ruleId: 'STAT.GST.RETURNS',
      requirementClass: 'SCORING',
      weight: 6,
      facts: [gstReturns],
      explanation:
        'No GST returns have been filed after Jul 2026, consistent with the registration having been cancelled on 02 Aug 2026.',
    }),
    assertion({
      claim: 'EPFO compliance for the declared manpower',
      outcome: 'INDETERMINATE',
      ruleId: 'STAT.EPFO.FILED',
      requirementClass: 'SCORING',
      weight: 5,
      facts: [epfo],
      explanation: 'EPFO compliance could not be established.',
      indeterminateReason:
        'The EPFO establishment API was degraded and no ECR challan was supplied with the bid. A human verification task is queued.',
    }),
    assertion({
      claim: 'ESIC employer code is valid and contributions are current',
      outcome: 'INDETERMINATE',
      ruleId: 'STAT.ESIC.VALID',
      requirementClass: 'SCORING',
      weight: 5,
      facts: [esic],
      explanation: 'ESIC compliance could not be established.',
      indeterminateReason: 'ESIC unreachable since 09:14 IST. A human verification task is queued.',
    }),
    assertion({
      claim: 'Local content ≥ 50% for Class-I supplier status',
      outcome: 'INDETERMINATE',
      ruleId: 'TENDER.MII.CLASS_I',
      requirementClass: 'SCORING',
      weight: 7,
      facts: [localContent],
      authority: 'PPP-MII Order 2017 and revisions',
      explanation: 'Local content could not be established.',
      indeterminateReason: 'No local-content certificate was uploaded with the bid.',
    }),
    assertion({
      claim: 'OEM authorisation is valid for the quoted product',
      outcome: 'INDETERMINATE',
      ruleId: 'TENDER.OEM.AUTH',
      requirementClass: 'SCORING',
      weight: 6,
      facts: [oem],
      explanation: 'OEM authorisation could not be established.',
      indeterminateReason: 'The authorisation letter is absent from the bid package.',
    }),
  ];

  const compliance = scoreFrom(assertions);
  const risk: RiskAssessment = {
    level: 'LOW',
    probability: 0.14,
    contributions: [
      { feature: 'No forensic anomaly on any submitted document', shap: -0.18, fact_id: turnover.fact_id },
      { feature: 'No relationship edge to any co-bidder', shap: -0.11, fact_id: null },
      { feature: 'Recent GST registration cancellation', shap: 0.09, fact_id: gstinCancelled.fact_id },
    ],
  };

  const flags: Flag[] = [
    {
      kind: 'KNOCK_OUT',
      label: '2 KNOCK-OUT GATES',
      detail: 'GSTIN cancelled 02-Aug-2026 (before bid date) · not on the Udyam register',
    },
    {
      kind: 'INDETERMINATE',
      label: '4 INDETERMINATE',
      detail: 'EPFO, ESIC, local content and OEM authorisation could not be established',
    },
  ];

  const exceptions: Exception[] = [
    {
      exception_id: 'EXC-HF-1',
      assertion_id: assertions[0]!.assertion_id,
      severity: 'CRITICAL',
      title: 'GSTIN cancelled before the bid submission date',
      detail:
        'Established at tier T1 from the GSTN taxpayer search. A mandatory statutory requirement is unmet on authoritative evidence.',
      rank: 1,
      resolvable_by_officer: false,
    },
    {
      exception_id: 'EXC-HF-2',
      assertion_id: assertions[1]!.assertion_id,
      severity: 'CRITICAL',
      title: 'MSE preference claimed but no Udyam registration found',
      detail: 'The claimed category cannot be granted without a valid registration on the Udyam register.',
      rank: 2,
      resolvable_by_officer: false,
    },
  ];

  const facts = collectFacts(assertions, [
    gstinCancelled,
    gstinIdentity,
    udyamAbsent,
    panFact,
    debarment,
    mca,
    turnover,
    dsc,
    gstReturns,
    epfo,
    esic,
    localContent,
    oem,
  ]);

  const summary: BidderSummary = {
    bidder_id: id,
    legal_name: 'Hydroflow Engineering Pvt Ltd',
    enterprise_class: 'SMALL',
    gstin,
    pan_masked: maskPan(pan),
    udyam: null,
    compliance,
    risk,
    flags,
    recommendation: 'NON_RESPONSIVE',
    primary_action: 'REVIEW',
    attention_rank: 1,
    cluster_id: null,
    decision: null,
  };

  return {
    summary,
    dossier: {
      run_id: DEMO_RUN_ID,
      tender_id: DEMO_TENDER_ID,
      bidder: summary,
      as_of: AS_OF,
      assertions,
      exceptions,
      facts,
      documents: [
        doc({
          id: 'DOC-HF-TO',
          bidder: id,
          label: 'CA turnover certificate',
          type: 'TURNOVER_CERTIFICATE',
          pages: 3,
          bornDigital: true,
          issuedOn: '2026-06-18',
        }),
      ],
      cross_doc_checks: [],
      brief: [
        'Recommended: non-responsive — 2 knock-out gates unmet, both established at tier T1.',
        'GSTIN 33AAFCH2891K1Z8 was cancelled on 02 Aug 2026, before the bid submission date of 14 Sep 2026 (rule STAT.GST.ACTIVE v4).',
        'The bidder claimed MSE preference but holds no active Udyam registration (rule STAT.MSME.UDYAM_VALID v3).',
        'Integrity risk is LOW: no forensic anomaly and no relationship edge to any co-bidder.',
      ],
    },
  };
}

function buildSterlingCluster(): BuiltBidder[] {
  const members: Array<{
    id: string;
    name: string;
    pan: string;
    rank: number;
    lead: boolean;
  }> = [
    { id: 'BDR-STERLING', name: 'Sterling Fluid Systems Pvt Ltd', pan: 'AAECS4417M', rank: 2, lead: true },
    { id: 'BDR-PRECISION', name: 'Precision Hydro Systems Pvt Ltd', pan: 'AAFCP6620N', rank: 5, lead: false },
    { id: 'BDR-COASTAL', name: 'Coastal Pumpworks Pvt Ltd', pan: 'AAGCC8134J', rank: 6, lead: false },
  ];

  return members.map((m) => {
    const gstin = buildGstin('33', m.pan, '1');
    const gstinFact = fact({ type: 'GSTIN_STATUS', display: 'ACTIVE · returns filed through Aug 2026', tier: 'T1', sourceId: 'gstn' });
    const panFact = fact({ type: 'PAN_STATUS', display: 'VALID · name matches', tier: 'T1', sourceId: 'pan' });
    const udyam = fact({ type: 'UDYAM_STATUS', display: 'ACTIVE · Small', tier: 'T0', sourceId: 'digilocker', rung: 2 });
    const debar = fact({ type: 'DEBARMENT', display: 'Not present on any of 6 registries', tier: 'T1', sourceId: 'debarment' });
    const mca = fact({ type: 'MCA_STATUS', display: 'Active', tier: 'T1', sourceId: 'mca21' });
    const director = fact({
      type: 'DIRECTOR_DIN',
      display: 'DIN 0289•• — S. Raghavan',
      tier: 'T1',
      sourceId: 'mca21',
    });
    const bank = fact({
      type: 'EMD_BANK_ACCOUNT',
      display: 'IFSC IDIB000M014 · A/C ••••4417',
      tier: 'T1',
      sourceId: 'banking',
    });
    const submissionIp = fact({
      type: 'SUBMISSION_FINGERPRINT',
      display: '103.21.•••.•• · same device fingerprint',
      tier: 'T1',
      sourceId: 'gem',
    });
    const turnover = fact({ type: 'TURNOVER_FY', display: '₹31,20,00,000', tier: 'T0', sourceId: 'digilocker', rung: 2 });
    const epfo = fact({
      type: 'EPFO_STATUS',
      display: 'ECR filed through Aug 2026',
      tier: 'T2',
      sourceId: 'epfo',
      rung: 3,
      degradedReason: 'EPFO API degraded; establishment code verified from the signed ECR challan',
    });
    const localContent = fact({ type: 'LOCAL_CONTENT', display: 'Class-I · 62% declared', tier: 'T2', sourceId: 'doc', rung: 3 });

    const assertions: Assertion[] = [
      assertion({
        claim: 'GSTIN is active as of the bid submission date',
        outcome: 'SATISFIED',
        ruleId: 'STAT.GST.ACTIVE',
        ruleVersion: 4,
        requirementClass: 'MANDATORY_STATUTORY',
        weight: 10,
        facts: [gstinFact],
        authority: 'GeM GTC clause 3.1',
        explanation: `GSTIN ${gstin} is Active as of 14 Sep 2026; returns filed through Aug 2026.`,
        knockOut: true,
      }),
      assertion({
        claim: 'PAN is valid and the registered name matches',
        outcome: 'SATISFIED',
        ruleId: 'STAT.PAN.VALID',
        requirementClass: 'MANDATORY_STATUTORY',
        weight: 9,
        facts: [panFact],
        explanation: 'PAN verified; name matches the bid and the embedded PAN inside the GSTIN.',
      }),
      assertion({
        claim: 'Udyam registration is valid and the claimed category matches',
        outcome: 'SATISFIED',
        ruleId: 'STAT.MSME.UDYAM_VALID',
        ruleVersion: 3,
        requirementClass: 'MANDATORY_IF_CLAIMED',
        weight: 8,
        facts: [udyam],
        authority: 'MSMED Act 2006; S.O. 2119(E) dated 26-06-2020',
        explanation: 'Issuer-signed Udyam certificate pulled from DigiLocker with the bidder’s consent. Category Small matches the claim.',
      }),
      assertion({
        claim: 'Not present on any debarment registry',
        outcome: 'SATISFIED',
        ruleId: 'STAT.DEBAR.NONE',
        requirementClass: 'MANDATORY_STATUTORY',
        weight: 10,
        facts: [debar],
        explanation: 'Checked against 6 registries including the GeM caution list.',
      }),
      assertion({
        claim: 'Company status with MCA is Active',
        outcome: 'SATISFIED',
        ruleId: 'STAT.MCA.ACTIVE',
        requirementClass: 'MANDATORY_STATUTORY',
        weight: 7,
        facts: [mca, director],
        explanation: 'MCA21 master data reports status Active. Director record retrieved with the filing history.',
      }),
      assertion({
        claim: 'Annual turnover meets the tender threshold of ₹5,00,00,000',
        outcome: 'SATISFIED',
        ruleId: 'TENDER.FIN.PRIOR_TURNOVER',
        requirementClass: 'MANDATORY_TENDER',
        weight: 6,
        facts: [turnover],
        explanation: 'Turnover established from an issuer-signed document pulled with consent.',
      }),
      assertion({
        claim: 'EPFO compliance for the declared manpower',
        outcome: 'SATISFIED',
        ruleId: 'STAT.EPFO.FILED',
        requirementClass: 'SCORING',
        weight: 5,
        facts: [epfo],
        explanation: 'Establishment code valid; ECR filing regular through Aug 2026.',
      }),
      assertion({
        claim: 'Local content ≥ 50% for Class-I supplier status',
        outcome: 'SATISFIED',
        ruleId: 'TENDER.MII.CLASS_I',
        requirementClass: 'SCORING',
        weight: 7,
        facts: [localContent],
        authority: 'PPP-MII Order 2017 and revisions',
        explanation:
          'Declared local content 62%, certified by a cost accountant whose ICMAI membership number was verified. Arithmetic re-checked.',
      }),
      assertion({
        claim: 'EMD instrument is authentic and drawn on the bidder’s own account',
        outcome: 'SATISFIED',
        ruleId: 'TENDER.EMD.VALID',
        requirementClass: 'MANDATORY_TENDER',
        weight: 6,
        facts: [bank],
        explanation: 'UTR verified against the issuing bank. The instrument cleared.',
      }),
      assertion({
        claim: 'Bid submitted independently of other participants',
        outcome: 'INDETERMINATE',
        ruleId: 'TENDER.INTEGRITY.INDEPENDENCE',
        requirementClass: 'INFORMATIONAL',
        weight: 4,
        facts: [submissionIp, bank, director],
        explanation:
          'Independence could not be established. Shared attributes with two co-bidders were recorded and routed to vigilance; this does not affect the compliance score.',
        indeterminateReason:
          'Shared director, shared EMD bank account and a shared submission fingerprint with 2 co-bidders. Referred for vigilance assessment.',
      }),
    ];

    const compliance = scoreFrom(assertions);
    const risk: RiskAssessment = {
      level: 'CRITICAL',
      probability: 0.81,
      contributions: [
        { feature: 'Shared EMD bank account with two co-bidders', shap: 0.31, fact_id: bank.fact_id },
        { feature: 'Shared director (DIN 0289••) across three bidders', shap: 0.27, fact_id: director.fact_id },
        { feature: 'Identical submission fingerprint', shap: 0.19, fact_id: submissionIp.fact_id },
      ],
    };

    const flags: Flag[] = [
      {
        kind: 'CLUSTER',
        label: 'CLUSTER OF 3',
        detail: 'Shared director (DIN 0289••), shared bank account on EMD, same submission IP',
      },
    ];

    const exceptions: Exception[] = [
      {
        exception_id: `EXC-${m.id}-1`,
        assertion_id: assertions[9]!.assertion_id,
        severity: 'CRITICAL',
        title: 'These bidders are not independent on the following evidence',
        detail:
          'Three participants share a director, an EMD bank account and a submission fingerprint. This is a finding for a vigilance officer to assess, not a compliance failure.',
        rank: 1,
        resolvable_by_officer: false,
      },
    ];

    const facts = collectFacts(assertions, [
      gstinFact,
      panFact,
      udyam,
      debar,
      mca,
      director,
      bank,
      submissionIp,
      turnover,
      epfo,
      localContent,
    ]);

    const summary: BidderSummary = {
      bidder_id: m.id,
      legal_name: m.name,
      enterprise_class: 'SMALL',
      gstin,
      pan_masked: maskPan(m.pan),
      udyam: `TN-02-00${m.rank}1947`,
      compliance,
      risk,
      flags,
      recommendation: 'ESCALATE',
      primary_action: 'ESCALATE',
      attention_rank: m.rank,
      cluster_id: 'CLU-001',
      decision: null,
    };

    return {
      summary,
      dossier: {
        run_id: DEMO_RUN_ID,
        tender_id: DEMO_TENDER_ID,
        bidder: summary,
        as_of: AS_OF,
        assertions,
        exceptions,
        facts,
        documents: [
          doc({
            id: `DOC-${m.id}-EMD`,
            bidder: m.id,
            label: 'EMD instrument',
            type: 'EMD',
            pages: 1,
            bornDigital: true,
            issuedOn: '2026-09-10',
          }),
        ],
        cross_doc_checks: [],
        brief: [
          'Recommended: escalate — every compliance requirement is satisfied, and that is the reason to look closer.',
          `Compliance is ${round1(compliance.score)} at ${round1(compliance.coverage)}% coverage: no knock-out gate is unmet and no document carries a forensic anomaly.`,
          'Integrity risk is CRITICAL: a shared director, a shared EMD bank account and an identical submission fingerprint place this bidder in a group of three that is not independent.',
          'Relationship findings do not affect the compliance score and are not a conclusion. The specific edges are listed for a vigilance officer to assess.',
        ],
      },
    };
  });
}

function buildKaveri(): BuiltBidder {
  const id = 'BDR-KAVERI';
  const pan = 'AAJCK4471K';
  const gstin = buildGstin('33', pan, '1');

  const gstinFact = fact({
    type: 'GSTIN_STATUS',
    display: 'ACTIVE · returns filed through Aug 2026',
    tier: 'T1',
    sourceId: 'gstn',
    adapter: 'gstn@1.4',
  });
  const udyam = fact({
    type: 'UDYAM_STATUS',
    display: 'ACTIVE · Micro · TN-02-0043915',
    tier: 'T0',
    sourceId: 'digilocker',
    rung: 2,
    adapter: 'digilocker@2.1',
  });
  const panFact = fact({ type: 'PAN_STATUS', display: 'VALID · name matches', tier: 'T1', sourceId: 'pan' });
  const debar = fact({ type: 'DEBARMENT', display: 'Not present on any of 6 registries', tier: 'T1', sourceId: 'debarment' });
  const mca = fact({ type: 'MCA_STATUS', display: 'Active', tier: 'T1', sourceId: 'mca21' });

  /** The showcase fact: read off a document, tier T3, tamper-screened. */
  const turnoverFact = fact({
    type: 'TURNOVER_FY',
    display: '₹42,00,00,000',
    tier: 'T3',
    sourceId: 'doc',
    rung: 4,
    adapter: 'netra-kie@2026.09.1',
    confidence: 0.91,
    fieldId: 'FLD-KAVERI-TURNOVER',
  });
  const itrTurnover = fact({
    type: 'TURNOVER_FY_ITR',
    display: '₹4,20,00,000',
    tier: 'T2',
    sourceId: 'doc',
    rung: 3,
    adapter: 'netra-kie@2026.09.1',
    confidence: 0.97,
    fieldId: 'FLD-KAVERI-ITR',
  });
  const esic = fact({
    type: 'ESIC_STATUS',
    display: 'could not be established',
    tier: 'T4',
    sourceId: 'esic',
    rung: 5,
    degradedReason: 'ESIC verification route unreachable since 09:14 IST; human task queued',
  });
  const localContent = fact({ type: 'LOCAL_CONTENT', display: 'Class-I · 55% declared', tier: 'T2', sourceId: 'doc', rung: 3 });
  const epfo = fact({
    type: 'EPFO_STATUS',
    display: 'ECR filed through Jul 2026',
    tier: 'T3',
    sourceId: 'epfo',
    rung: 4,
    degradedReason: 'EPFO establishment API degraded; read from the supplied ECR challan',
  });

  const core: Assertion[] = [
    assertion({
      claim: `GSTIN ${gstin} is Active`,
      outcome: 'SATISFIED',
      ruleId: 'STAT.GST.ACTIVE',
      ruleVersion: 4,
      requirementClass: 'MANDATORY_STATUTORY',
      weight: 10,
      facts: [gstinFact],
      authority: 'GeM GTC clause 3.1',
      explanation: `GSTIN ${gstin} is Active as of 14 Sep 2026; returns filed through Aug 2026.`,
      knockOut: true,
    }),
    assertion({
      claim: 'Udyam registration is active and the category Micro matches the claim',
      outcome: 'SATISFIED',
      ruleId: 'STAT.MSME.UDYAM_VALID',
      ruleVersion: 3,
      requirementClass: 'MANDATORY_IF_CLAIMED',
      weight: 8,
      facts: [udyam],
      authority: 'MSMED Act 2006; S.O. 2119(E) dated 26-06-2020',
      explanation:
        'Udyam TN-02-0043915 is ACTIVE and registered as Micro, matching the claimed category. Issuer-signed document, signature valid.',
    }),
    assertion({
      claim: 'PAN is valid and the registered name matches',
      outcome: 'SATISFIED',
      ruleId: 'STAT.PAN.VALID',
      requirementClass: 'MANDATORY_STATUTORY',
      weight: 9,
      facts: [panFact],
      explanation: 'PAN verified; the PAN embedded inside the GSTIN matches the registered PAN.',
    }),
    assertion({
      claim: 'Not present on any debarment registry',
      outcome: 'SATISFIED',
      ruleId: 'STAT.DEBAR.NONE',
      requirementClass: 'MANDATORY_STATUTORY',
      weight: 10,
      facts: [debar],
      explanation: 'Checked against 6 registries including the GeM caution list.',
    }),
    assertion({
      claim: 'Company status with MCA is Active',
      outcome: 'SATISFIED',
      ruleId: 'STAT.MCA.ACTIVE',
      requirementClass: 'MANDATORY_STATUTORY',
      weight: 7,
      facts: [mca],
      explanation: 'MCA21 master data reports status Active.',
    }),
    assertion({
      claim: 'Turnover FY 2024–25 declared on the CA certificate',
      outcome: 'SATISFIED',
      ruleId: 'TENDER.FIN.PRIOR_TURNOVER',
      requirementClass: 'SCORING',
      weight: 7,
      facts: [turnoverFact, itrTurnover],
      explanation:
        'Turnover read from page 3 of the chartered accountant’s certificate at confidence 0.91. The figure is contradicted by the ITR acknowledgement and the page carries forensic anomalies — raised as an exception, not a failure.',
    }),
    assertion({
      claim: 'EPFO compliance for the declared manpower',
      outcome: 'SATISFIED',
      ruleId: 'STAT.EPFO.FILED',
      requirementClass: 'SCORING',
      weight: 5,
      facts: [epfo],
      explanation: 'ECR filing read from the supplied challan while the EPFO API was degraded. Established at tier T3.',
    }),
    assertion({
      claim: 'ESIC employer code is valid and contributions are current',
      outcome: 'INDETERMINATE',
      ruleId: 'STAT.ESIC.VALID',
      requirementClass: 'SCORING',
      weight: 5,
      facts: [esic],
      explanation: 'ESIC compliance could not be established: the verification route was unreachable.',
      indeterminateReason:
        'ESIC unreachable since 09:14 IST. A human verification task is queued with the employer code and a deep link.',
    }),
    assertion({
      claim: 'Local content ≥ 50% for Class-I supplier status',
      outcome: 'SATISFIED',
      ruleId: 'TENDER.MII.CLASS_I',
      requirementClass: 'SCORING',
      weight: 7,
      facts: [localContent],
      authority: 'PPP-MII Order 2017 and revisions',
      explanation:
        'Declared 55% local content. The contract value sits below the threshold at which a statutory auditor’s certificate is required, so this rests on self-declaration and is weighted accordingly.',
    }),
  ];

  // Ten further requirements, all cleanly established, that make up the
  // "18 of 18 sourced" the drill-down reports.
  const routine = buildRoutineAssertions(id, [
    ['Registered office address matches the bid documents', 'STAT.MCA.ADDRESS', 'mca21', 'T1', 4],
    ['Authorised signatory holds a valid DSC', 'TENDER.SIG.DSC_VALID', 'gem', 'T1', 5],
    ['Bid submitted within the tender window', 'TENDER.PROC.ON_TIME', 'gem', 'T0', 6],
    ['EMD instrument is authentic', 'TENDER.EMD.VALID', 'banking', 'T1', 6],
    ['OEM authorisation is valid for the quoted product', 'TENDER.OEM.AUTH', 'gem', 'T1', 6],
    ['BIS licence covers the quoted standard', 'TENDER.BIS.LICENCE', 'bis', 'T1', 5],
    ['GST returns filed for the preceding six months', 'STAT.GST.RETURNS', 'gstn', 'T1', 6],
    ['No unsatisfied charges registered against the company', 'STAT.MCA.CHARGES', 'mca21', 'T1', 4],
    ['Certifying chartered accountant membership is valid', 'TENDER.FIN.CA_MEMBER', 'icai', 'T1', 4],
    ['Technical specification compliance sheet is complete', 'TENDER.TECH.SPEC_SHEET', 'doc', 'T2', 5],
  ]);

  const assertions = [...core, ...routine];

  // The recency factor: GST return-filing status decays past its staleness SLA.
  const compliance = scoreFrom(assertions, { 'STAT.GST.RETURNS': 0.88 });

  const risk: RiskAssessment = {
    level: 'HIGH',
    probability: 0.67,
    contributions: [
      { feature: 'Turnover certificate tamper probability 0.62', shap: 0.34, fact_id: turnoverFact.fact_id },
      {
        feature: 'Turnover contradicted across documents (one digit apart)',
        shap: 0.22,
        fact_id: itrTurnover.fact_id,
      },
      { feature: 'No digital signature on a normally-signed document type', shap: 0.11, fact_id: turnoverFact.fact_id },
    ],
  };

  const flags: Flag[] = [
    {
      kind: 'TAMPER_SUSPECTED',
      label: 'TAMPER SUSPECTED',
      detail: 'Turnover certificate p.3: error-level anomaly + font break at the amount field',
    },
    {
      kind: 'INDETERMINATE',
      label: '1 INDETERMINATE',
      detail: 'ESIC unreachable — human verification task queued',
    },
  ];

  const exceptions: Exception[] = [
    {
      exception_id: 'EXC-KV-1',
      assertion_id: core[5]!.assertion_id,
      severity: 'HIGH',
      title: 'Turnover certificate shows signs of alteration',
      detail:
        'Fusion tamper probability 0.62, localised to the amount field on page 3. The ITR acknowledgement states ₹4,20,00,000 — one digit apart from the certificate. Established at tier T3, so this raises a question rather than a failure.',
      rank: 1,
      resolvable_by_officer: true,
    },
    {
      exception_id: 'EXC-KV-2',
      assertion_id: core[7]!.assertion_id,
      severity: 'MODERATE',
      title: 'ESIC compliance could not be established',
      detail: 'The ESIC verification route has been unreachable since 09:14 IST. A human verification task is queued.',
      rank: 2,
      resolvable_by_officer: true,
    },
  ];

  const facts = collectFacts(assertions, [
    gstinFact,
    udyam,
    panFact,
    debar,
    mca,
    turnoverFact,
    itrTurnover,
    esic,
    localContent,
    epfo,
  ]);

  const summary: BidderSummary = {
    bidder_id: id,
    legal_name: 'Kaveri Pumps & Systems',
    enterprise_class: 'MICRO',
    gstin,
    pan_masked: maskPan(pan),
    udyam: 'TN-02-0043915',
    compliance,
    risk,
    flags,
    recommendation: 'REVIEW_REQUIRED',
    primary_action: 'INSPECT',
    attention_rank: 3,
    cluster_id: null,
    decision: null,
  };

  const documents: SatyapanDocument[] = [
    doc({
      id: 'DOC-KAVERI-TURNOVER',
      bidder: id,
      label: 'Chartered accountant turnover certificate',
      type: 'TURNOVER_CERTIFICATE',
      pages: 3,
      bornDigital: true,
      issuedOn: '2026-05-28',
    }),
    doc({
      id: 'DOC-KAVERI-ITR',
      bidder: id,
      label: 'ITR acknowledgement FY 2024–25',
      type: 'ITR_ACK',
      pages: 2,
      bornDigital: true,
      issuedOn: '2025-09-12',
    }),
    doc({
      id: 'DOC-KAVERI-UDYAM',
      bidder: id,
      label: 'Udyam registration certificate',
      type: 'UDYAM_CERTIFICATE',
      pages: 1,
      bornDigital: true,
      issuedOn: '2021-07-14',
    }),
  ];

  const crossDoc: CrossDocCheck[] = [
    {
      field: 'Turnover FY 2024–25',
      observations: [
        {
          doc_id: 'DOC-KAVERI-TURNOVER',
          doc_label: 'CA turnover certificate',
          page: 3,
          value_display: '₹42,00,00,000',
        },
        {
          doc_id: 'DOC-KAVERI-ITR',
          doc_label: 'ITR acknowledgement',
          page: 1,
          value_display: '₹4,20,00,000',
        },
      ],
      note: 'One digit apart. This is the strongest signal on the page.',
    },
  ];

  return {
    summary,
    dossier: {
      run_id: DEMO_RUN_ID,
      tender_id: DEMO_TENDER_ID,
      bidder: summary,
      as_of: AS_OF,
      assertions,
      exceptions,
      facts,
      documents,
      cross_doc_checks: crossDoc,
      brief: [
        'Recommended: review required — 1 tamper exception at tier T3. No knock-out gate is unmet.',
        'Turnover FY 2024–25 was read as ₹42,00,00,000 from page 3 of the CA certificate at confidence 0.91 (rule TENDER.FIN.PRIOR_TURNOVER).',
        'The same figure appears as ₹4,20,00,000 on the ITR acknowledgement. The two are one digit apart.',
        'The page carries an error-level anomaly and a font-metric break at the amount field; fusion tamper probability is 0.62.',
        'A tier-T3 finding cannot assert a failure. This is raised for your decision, not resolved against the bidder.',
      ],
    },
  };
}

function buildAnand(): BuiltBidder {
  const id = 'BDR-ANAND';
  const pan = 'AACFA9920R';
  const gstin = buildGstin('33', pan, '1');

  const gstinFact = fact({ type: 'GSTIN_STATUS', display: 'ACTIVE · returns filed through Aug 2026', tier: 'T1', sourceId: 'gstn' });
  const udyam = fact({
    type: 'UDYAM_STATUS',
    display: 'ACTIVE · Micro · TN-33-0018842',
    tier: 'T0',
    sourceId: 'digilocker',
    rung: 2,
  });
  const panFact = fact({ type: 'PAN_STATUS', display: 'VALID · name matches', tier: 'T1', sourceId: 'pan' });
  const debar = fact({ type: 'DEBARMENT', display: 'Not present on any of 6 registries', tier: 'T1', sourceId: 'debarment' });
  const turnoverActual = fact({
    type: 'TURNOVER_FY',
    display: '₹2,90,00,000',
    tier: 'T2',
    sourceId: 'doc',
    rung: 3,
  });
  const epfo = fact({ type: 'EPFO_STATUS', display: 'ECR filed through Aug 2026', tier: 'T1', sourceId: 'epfo' });
  const localContent = fact({ type: 'LOCAL_CONTENT', display: 'Class-I · 71% declared', tier: 'T2', sourceId: 'doc', rung: 3 });

  const assertions: Assertion[] = [
    assertion({
      claim: `GSTIN ${gstin} is Active`,
      outcome: 'SATISFIED',
      ruleId: 'STAT.GST.ACTIVE',
      ruleVersion: 4,
      requirementClass: 'MANDATORY_STATUTORY',
      weight: 10,
      facts: [gstinFact],
      explanation: `GSTIN ${gstin} is Active as of 14 Sep 2026; returns filed through Aug 2026.`,
      knockOut: true,
    }),
    assertion({
      claim: 'Udyam registration is active and the category Micro matches the claim',
      outcome: 'SATISFIED',
      ruleId: 'STAT.MSME.UDYAM_VALID',
      ruleVersion: 3,
      requirementClass: 'MANDATORY_IF_CLAIMED',
      weight: 8,
      facts: [udyam],
      authority: 'MSMED Act 2006; S.O. 2119(E) dated 26-06-2020',
      explanation: 'Udyam TN-33-0018842 is ACTIVE and registered as Micro, matching the claimed category.',
    }),
    assertion({
      claim: 'PAN is valid and the registered name matches',
      outcome: 'SATISFIED',
      ruleId: 'STAT.PAN.VALID',
      requirementClass: 'MANDATORY_STATUTORY',
      weight: 9,
      facts: [panFact],
      explanation: 'PAN verified; name matches the bid.',
    }),
    assertion({
      claim: 'Not present on any debarment registry',
      outcome: 'SATISFIED',
      ruleId: 'STAT.DEBAR.NONE',
      requirementClass: 'MANDATORY_STATUTORY',
      weight: 10,
      facts: [debar],
      explanation: 'Checked against 6 registries including the GeM caution list.',
    }),
    // The fairness story, visible on screen.
    assertion({
      claim: 'Annual turnover meets the tender threshold of ₹5,00,00,000',
      outcome: 'NOT_APPLICABLE',
      ruleId: 'TENDER.FIN.PRIOR_TURNOVER',
      requirementClass: 'MANDATORY_TENDER',
      weight: 6,
      facts: [udyam, turnoverActual],
      authority: 'GFR 2017 & MSE procurement policy (ENTITLE.MSE.TURNOVER_RELIEF v2)',
      explanation:
        'Prior-turnover criteria are not applicable: the bidder is a registered Micro enterprise and is entitled to relief. This relief was not claimed by the bidder.',
      exemption: {
        instrument: 'GFR 2017 & MSE procurement policy',
        claimed_by_bidder: false,
      },
    }),
    assertion({
      claim: 'Prior experience of comparable supply',
      outcome: 'NOT_APPLICABLE',
      ruleId: 'TENDER.EXP.PRIOR_EXPERIENCE',
      requirementClass: 'MANDATORY_TENDER',
      weight: 5,
      facts: [udyam],
      authority: 'GFR 2017 & MSE procurement policy (ENTITLE.MSE.TURNOVER_RELIEF v2)',
      explanation:
        'Prior-experience criteria are not applicable for the same relief. Quality criteria continue to apply and are met.',
      exemption: {
        instrument: 'GFR 2017 & MSE procurement policy',
        claimed_by_bidder: false,
      },
    }),
    assertion({
      claim: 'EPFO compliance for the declared manpower',
      outcome: 'SATISFIED',
      ruleId: 'STAT.EPFO.FILED',
      requirementClass: 'SCORING',
      weight: 5,
      facts: [epfo],
      explanation: 'Establishment code valid; ECR filing regular through Aug 2026.',
    }),
    assertion({
      claim: 'Local content ≥ 50% for Class-I supplier status',
      outcome: 'SATISFIED',
      ruleId: 'TENDER.MII.CLASS_I',
      requirementClass: 'SCORING',
      weight: 7,
      facts: [localContent],
      authority: 'PPP-MII Order 2017 and revisions',
      explanation: 'Declared 71% local content; certifying professional’s membership verified and arithmetic re-checked.',
    }),
    ...buildRoutineAssertions(id, [
      ['Bid submitted within the tender window', 'TENDER.PROC.ON_TIME', 'gem', 'T0', 6],
      ['EMD instrument is authentic', 'TENDER.EMD.VALID', 'banking', 'T1', 6],
      ['Authorised signatory holds a valid DSC', 'TENDER.SIG.DSC_VALID', 'gem', 'T1', 5],
      ['GST returns filed for the preceding six months', 'STAT.GST.RETURNS', 'gstn', 'T1', 6],
      ['Technical specification compliance sheet is complete', 'TENDER.TECH.SPEC_SHEET', 'doc', 'T2', 5],
    ]),
  ];

  const compliance = scoreFrom(assertions);
  const risk: RiskAssessment = {
    level: 'LOW',
    probability: 0.08,
    contributions: [
      { feature: 'All documents born-digital and signature-valid', shap: -0.21, fact_id: udyam.fact_id },
      { feature: 'No relationship edge to any co-bidder', shap: -0.14, fact_id: null },
      { feature: 'Filing history regular across GST and EPFO', shap: -0.09, fact_id: epfo.fact_id },
    ],
  };

  const flags: Flag[] = [
    {
      kind: 'EXEMPTION_APPLIED',
      label: 'EXEMPTION APPLIED',
      detail: 'Turnover criterion N/A — MSE relief under GFR 2017; would have failed without it',
    },
  ];

  const facts = collectFacts(assertions, [
    gstinFact,
    udyam,
    panFact,
    debar,
    turnoverActual,
    epfo,
    localContent,
  ]);

  const summary: BidderSummary = {
    bidder_id: id,
    legal_name: 'Anand Engineering Works',
    enterprise_class: 'MICRO',
    gstin,
    pan_masked: maskPan(pan),
    udyam: 'TN-33-0018842',
    compliance,
    risk,
    flags,
    recommendation: 'PROCEED',
    primary_action: 'QUALIFY',
    attention_rank: 4,
    cluster_id: null,
    decision: null,
  };

  return {
    summary,
    dossier: {
      run_id: DEMO_RUN_ID,
      tender_id: DEMO_TENDER_ID,
      bidder: summary,
      as_of: AS_OF,
      assertions,
      exceptions: [],
      facts,
      documents: [
        doc({
          id: 'DOC-ANAND-UDYAM',
          bidder: id,
          label: 'Udyam registration certificate',
          type: 'UDYAM_CERTIFICATE',
          pages: 1,
          bornDigital: true,
          issuedOn: '2022-02-09',
        }),
      ],
      cross_doc_checks: [],
      brief: [
        'Recommended: proceed — every applicable requirement is satisfied and integrity risk is LOW.',
        'Prior-turnover and prior-experience criteria are not applicable: this is a registered Micro enterprise entitled to relief under GFR 2017 (rule ENTITLE.MSE.TURNOVER_RELIEF v2).',
        'The bidder did not claim this relief. Without it, declared turnover of ₹2,90,00,000 would have failed the ₹5,00,00,000 threshold and the bid would have been non-responsive.',
      ],
    },
  };
}

/** Requirements that are simply met, so the queue can honestly say so. */
function buildRoutineAssertions(
  bidderId: string,
  rows: Array<[claim: string, ruleId: string, sourceId: string, tier: TrustTier, weight: number]>,
): Assertion[] {
  return rows.map(([claim, ruleId, sourceId, tier, weight]) => {
    const f = fact({
      type: ruleId.split('.').pop() ?? 'FACT',
      display: 'Verified',
      tier,
      sourceId,
      rung: tier === 'T0' ? 2 : tier === 'T1' ? 1 : tier === 'T2' ? 3 : 4,
    });
    return assertion({
      claim,
      outcome: 'SATISFIED',
      ruleId,
      requirementClass: 'SCORING',
      weight,
      facts: [f],
      explanation: `Established from ${sourceId.toUpperCase()} at tier ${tier} for ${bidderId}.`,
    });
  });
}

/** Gather every fact referenced by an assertion into the dossier's fact map. */
function collectFacts(assertions: Assertion[], known: Fact[]): Record<string, Fact> {
  const map: Record<string, Fact> = {};
  for (const f of known) map[f.fact_id] = f;
  for (const a of assertions) {
    for (const fid of a.fact_ids) {
      if (!map[fid]) {
        // Routine assertions create their facts inline; recover them from the
        // assertion's own evidence so the map is always complete.
        const idx = a.fact_ids.indexOf(fid);
        map[fid] = {
          fact_id: fid,
          fact_type: a.rule_id.split('.').pop() ?? 'FACT',
          value_display: 'Verified',
          valid_from: '2024-04-01T00:00:00+05:30',
          valid_to: null,
          confidence: 1,
          field_id: null,
          evidence: {
            evidence_uri: a.evidence_uris[idx] ?? a.evidence_uris[0]!,
            evidence_sha256: a.evidence_hashes[idx] ?? a.evidence_hashes[0]!,
            retrieved_at: a.retrieved_at,
            source_id: 'gem',
            adapter: 'gem@1.0',
            rung: 1,
            tier: a.tier,
            degraded_reason: null,
          },
        };
      }
    }
  }
  return map;
}

/** The three further bidders with no exceptions. */
function buildCleanBidders(): BuiltBidder[] {
  const r = rng(SEED + 7);
  const specs: Array<[id: string, name: string, pan: string, cls: BidderSummary['enterprise_class']]> = [
    ['BDR-DECCAN', 'Deccan Flow Controls Pvt Ltd', 'AADCD3376Q', 'MEDIUM'],
    ['BDR-NILGIRI', 'Nilgiri Industrial Pumps', 'AAGFN5502P', 'SMALL'],
    ['BDR-VELAN', 'Velan Rotodynamics Pvt Ltd', 'AAHCV7718B', 'SMALL'],
  ];

  return specs.map(([id, name, pan, cls], i) => {
    const gstin = buildGstin('33', pan, '1');
    const assertions = buildRoutineAssertions(id, [
      ['GSTIN is active as of the bid submission date', 'STAT.GST.ACTIVE', 'gstn', 'T1', 10],
      ['PAN is valid and the registered name matches', 'STAT.PAN.VALID', 'pan', 'T1', 9],
      ['Not present on any debarment registry', 'STAT.DEBAR.NONE', 'debarment', 'T1', 10],
      ['Company status with MCA is Active', 'STAT.MCA.ACTIVE', 'mca21', 'T1', 7],
      ['Annual turnover meets the tender threshold', 'TENDER.FIN.PRIOR_TURNOVER', 'digilocker', 'T0', 6],
      ['EPFO compliance for the declared manpower', 'STAT.EPFO.FILED', 'epfo', 'T1', 5],
      ['Local content ≥ 50% for Class-I supplier status', 'TENDER.MII.CLASS_I', 'doc', 'T4', 7],
      ['EMD instrument is authentic', 'TENDER.EMD.VALID', 'banking', 'T1', 6],
      ['Bid submitted within the tender window', 'TENDER.PROC.ON_TIME', 'gem', 'T0', 6],
      ['Authorised signatory holds a valid DSC', 'TENDER.SIG.DSC_VALID', 'gem', 'T1', 5],
    ]);
    const compliance = scoreFrom(assertions);
    const summary: BidderSummary = {
      bidder_id: id,
      legal_name: name,
      enterprise_class: cls,
      gstin,
      pan_masked: maskPan(pan),
      udyam: cls === 'MEDIUM' ? null : `TN-14-00${20 + i}771`,
      compliance,
      risk: {
        level: 'LOW',
        probability: 0.05 + r.next() * 0.05,
        contributions: [
          { feature: 'No forensic anomaly on any submitted document', shap: -0.22, fact_id: null },
          { feature: 'No relationship edge to any co-bidder', shap: -0.15, fact_id: null },
        ],
      },
      flags: [],
      recommendation: 'PROCEED',
      primary_action: 'OPEN',
      attention_rank: 90 + i,
      cluster_id: null,
      decision: null,
    };
    return {
      summary,
      dossier: {
        run_id: DEMO_RUN_ID,
        tender_id: DEMO_TENDER_ID,
        bidder: summary,
        as_of: AS_OF,
        assertions,
        exceptions: [],
        facts: collectFacts(assertions, []),
        documents: [],
        cross_doc_checks: [],
        brief: [
          'Recommended: proceed — every applicable requirement is satisfied on tier T0–T2 evidence.',
          `Coverage is ${round1(compliance.coverage)}% with no indeterminate requirement.`,
        ],
      },
    };
  });
}

/* ------------------------------------------------------------------ */
/* Extracted fields and forensics for the showcase document            */
/* ------------------------------------------------------------------ */

export const DEMO_FIELDS: Record<string, ExtractedField[]> = {
  'DOC-KAVERI-TURNOVER': [
    {
      field_id: 'FLD-KAVERI-TURNOVER',
      doc_id: 'DOC-KAVERI-TURNOVER',
      field: 'TURNOVER_FY',
      raw: '₹42,00,00,000',
      normalised: 420000000,
      page: 3,
      bbox: [0.18, 0.42, 0.63, 0.52],
      confidence: 0.91,
      extractor: 'layoutlmv3-kie@2026.09.1',
    },
    {
      field_id: 'FLD-KAVERI-FY',
      doc_id: 'DOC-KAVERI-TURNOVER',
      field: 'FINANCIAL_YEAR',
      raw: 'FY 2024-25',
      normalised: '2024-25',
      page: 3,
      bbox: [0.18, 0.3, 0.42, 0.36],
      confidence: 0.98,
      extractor: 'layoutlmv3-kie@2026.09.1',
    },
    {
      field_id: 'FLD-KAVERI-CA',
      doc_id: 'DOC-KAVERI-TURNOVER',
      field: 'CA_MEMBERSHIP_NO',
      raw: '2•••47',
      normalised: null,
      page: 3,
      bbox: [0.18, 0.72, 0.48, 0.78],
      confidence: 0.94,
      extractor: 'layoutlmv3-kie@2026.09.1',
    },
  ],
  'DOC-KAVERI-ITR': [
    {
      field_id: 'FLD-KAVERI-ITR',
      doc_id: 'DOC-KAVERI-ITR',
      field: 'TURNOVER_FY_ITR',
      raw: '₹4,20,00,000',
      normalised: 42000000,
      page: 1,
      bbox: [0.2, 0.55, 0.6, 0.62],
      confidence: 0.97,
      extractor: 'layoutlmv3-kie@2026.09.1',
    },
  ],
};

export const DEMO_FORENSICS: Record<string, ForensicReport> = {
  'DOC-KAVERI-TURNOVER': {
    doc_id: 'DOC-KAVERI-TURNOVER',
    tamper_probability: 0.62,
    signature_present: false,
    heat_region: [0.16, 0.4, 0.66, 0.54],
    detectors: [
      { id: 'ela', label: 'Error-level analysis', contribution: 0.24 },
      { id: 'font', label: 'Font-metric break', contribution: 0.19 },
      { id: 'incremental', label: 'Incremental update', contribution: 0.14 },
      { id: 'metadata', label: 'Metadata ModDate', contribution: 0.05 },
      { id: 'quantisation', label: 'Quantisation tables', contribution: 0.0 },
      { id: 'copymove', label: 'Copy-move / clone', contribution: 0.0 },
      { id: 'signature', label: 'Signature & QR validation', contribution: 0.0 },
    ],
  },
  'DOC-KAVERI-ITR': {
    doc_id: 'DOC-KAVERI-ITR',
    tamper_probability: 0.03,
    signature_present: true,
    heat_region: null,
    detectors: [
      { id: 'ela', label: 'Error-level analysis', contribution: 0.01 },
      { id: 'font', label: 'Font-metric break', contribution: 0.0 },
      { id: 'incremental', label: 'Incremental update', contribution: 0.0 },
      { id: 'metadata', label: 'Metadata ModDate', contribution: 0.02 },
      { id: 'quantisation', label: 'Quantisation tables', contribution: 0.0 },
      { id: 'copymove', label: 'Copy-move / clone', contribution: 0.0 },
      { id: 'signature', label: 'Signature & QR validation', contribution: 0.0 },
    ],
  },
};

/**
 * The showcase evidence footer, fixed to the values the demo script names.
 * Everything else derives; this one is pinned so the rehearsal and the stage
 * show the same digest.
 */
export const SHOWCASE_EVIDENCE: EvidenceRef = {
  evidence_uri: 'vault://evidence/gstn/a3f9c1d87e42',
  evidence_sha256: 'a3f9c1d8' + demoDigest('kaveri-showcase').slice(8, 60) + '7e42',
  retrieved_at: RETRIEVED,
  source_id: 'gstn',
  adapter: 'gstn@1.4',
  rung: 1,
  tier: 'T1',
  degraded_reason: null,
};

/* ------------------------------------------------------------------ */
/* Source health and the run                                           */
/* ------------------------------------------------------------------ */

export function buildSources(): SourceHealth[] {
  const ok = (source_id: string, label: string, latency: number, tier: TrustTier): SourceHealth => ({
    source_id,
    label,
    status: 'OK',
    rung: tier === 'T0' ? 2 : 1,
    tier,
    breaker: 'CLOSED',
    latency_ms: latency,
    degraded_reason: null,
    queued_human_tasks: 0,
  });

  return [
    ok('gstn', 'GSTN', 412, 'T1'),
    ok('udyam', 'Udyam', 388, 'T1'),
    ok('pan', 'PAN / ITD', 501, 'T1'),
    ok('mca21', 'MCA21', 733, 'T1'),
    ok('gem', 'GeM platform', 190, 'T0'),
    ok('digilocker', 'DigiLocker', 640, 'T0'),
    ok('debarment', 'Debarment registries', 275, 'T1'),
    ok('banking', 'Banking / EMD', 820, 'T1'),
    ok('bis', 'BIS', 455, 'T2'),
    ok('icai', 'ICAI / ICMAI', 390, 'T2'),
    ok('nsic', 'NSIC', 610, 'T2'),
    ok('startup', 'Startup India / DPIIT', 350, 'T1'),
    ok('oem', 'OEM authorisation', 300, 'T2'),
    ok('doc', 'Bidder documents (NETRA)', 1450, 'T3'),
    {
      source_id: 'epfo',
      label: 'EPFO',
      status: 'DEGRADED',
      rung: 4,
      tier: 'T3',
      breaker: 'HALF_OPEN',
      latency_ms: 4200,
      degraded_reason: 'Establishment API timing out; reading the bidder-supplied ECR challan instead',
      queued_human_tasks: 0,
    },
    {
      source_id: 'esic',
      label: 'ESIC',
      status: 'UNREACHABLE',
      rung: 5,
      tier: 'T4',
      breaker: 'OPEN',
      latency_ms: null,
      degraded_reason: 'Unreachable since 09:14 IST; 1 human verification task queued',
      queued_human_tasks: 1,
    },
  ];
}

export function buildRun(): VerificationRun {
  const sources = buildSources();
  return {
    run_id: DEMO_RUN_ID,
    tender_id: DEMO_TENDER_ID,
    status: 'COMPLETE',
    started_at: '2026-09-14T10:39:30+05:30',
    completed_at: '2026-09-14T10:42:11+05:30',
    elapsed_ms: 161000,
    sources,
    coverage: 91,
    bidders_total: 9,
    bidders_done: 9,
  };
}

/* ------------------------------------------------------------------ */
/* The relationship graph                                              */
/* ------------------------------------------------------------------ */

export function buildGraph(): RelationshipGraph {
  return {
    tender_id: DEMO_TENDER_ID,
    nodes: [
      { id: 'BDR-STERLING', kind: 'BIDDER', label: 'Sterling Fluid Systems', cluster_id: 'CLU-001' },
      { id: 'BDR-PRECISION', kind: 'BIDDER', label: 'Precision Hydro Systems', cluster_id: 'CLU-001' },
      { id: 'BDR-COASTAL', kind: 'BIDDER', label: 'Coastal Pumpworks', cluster_id: 'CLU-001' },
      { id: 'BDR-DECCAN', kind: 'BIDDER', label: 'Deccan Flow Controls', cluster_id: null },
      { id: 'ATTR-DIN', kind: 'ATTRIBUTE', attribute_type: 'DIN', label: 'DIN 0289•• — S. Raghavan' },
      { id: 'ATTR-BANK', kind: 'ATTRIBUTE', attribute_type: 'BANK_ACCOUNT', label: 'A/C ••••4417 · IDIB000M014' },
      { id: 'ATTR-IP', kind: 'ATTRIBUTE', attribute_type: 'IP', label: 'Submission IP 103.21.•••.••' },
      { id: 'ATTR-AUDITOR', kind: 'ATTRIBUTE', attribute_type: 'AUDITOR', label: 'Statutory auditor M. No. 2••47' },
      { id: 'ATTR-PINCODE', kind: 'ATTRIBUTE', attribute_type: 'PINCODE', label: 'Pincode 600019' },
    ],
    edges: [
      edge('E1', 'BDR-STERLING', 'ATTR-DIN', 'VERY_HIGH', 'Shared director (DIN, from MCA21)'),
      edge('E2', 'BDR-PRECISION', 'ATTR-DIN', 'VERY_HIGH', 'Shared director (DIN, from MCA21)'),
      edge('E3', 'BDR-COASTAL', 'ATTR-DIN', 'VERY_HIGH', 'Shared director (DIN, from MCA21)'),
      edge('E4', 'BDR-STERLING', 'ATTR-BANK', 'VERY_HIGH', 'Shared bank account / IFSC on EMD'),
      edge('E5', 'BDR-PRECISION', 'ATTR-BANK', 'VERY_HIGH', 'Shared bank account / IFSC on EMD'),
      edge('E6', 'BDR-STERLING', 'ATTR-IP', 'HIGH', 'Same submission IP / device fingerprint'),
      edge('E7', 'BDR-COASTAL', 'ATTR-IP', 'HIGH', 'Same submission IP / device fingerprint'),
      // Hard negatives: coincidence, not conspiracy. Recorded, not clustered.
      edge('E8', 'BDR-DECCAN', 'ATTR-AUDITOR', 'MODERATE', 'Shared statutory auditor (CA membership no.)'),
      edge('E9', 'BDR-STERLING', 'ATTR-AUDITOR', 'MODERATE', 'Shared statutory auditor (CA membership no.)'),
      edge('E10', 'BDR-DECCAN', 'ATTR-PINCODE', 'WEAK', 'Same pincode — ignored alone'),
      edge('E11', 'BDR-COASTAL', 'ATTR-PINCODE', 'WEAK', 'Same pincode — ignored alone'),
    ],
    clusters: [
      {
        cluster_id: 'CLU-001',
        bidder_ids: ['BDR-STERLING', 'BDR-PRECISION', 'BDR-COASTAL'],
        modularity: 0.71,
        summary:
          'These three bidders are not independent on the following evidence: a shared director, a shared EMD bank account and an identical submission fingerprint.',
      },
    ],
  };
}

function edge(
  id: string,
  source: string,
  target: string,
  weight: RelationshipGraph['edges'][number]['weight'],
  signal: string,
): RelationshipGraph['edges'][number] {
  return {
    id,
    source,
    target,
    weight,
    signal,
    records: [
      {
        source_id: 'mca21',
        label: 'MCA21 master data',
        value: signal,
        retrieved_at: RETRIEVED,
      },
      {
        source_id: 'gem',
        label: 'GeM bid submission metadata',
        value: signal,
        retrieved_at: RETRIEVED,
      },
    ],
  };
}

/* ------------------------------------------------------------------ */
/* Reason codes, ledger, tenders                                       */
/* ------------------------------------------------------------------ */

export const REASON_CODES: ReasonCode[] = [
  { code: 'RC-01', label: 'All requirements verified on authoritative evidence', applies_to: ['QUALIFY'] },
  { code: 'RC-02', label: 'Exception reviewed and accepted with justification', applies_to: ['QUALIFY'] },
  { code: 'RC-03', label: 'Entitlement relief applied under GFR 2017', applies_to: ['QUALIFY'] },
  { code: 'RC-10', label: 'Document required to resolve a discrepancy', applies_to: ['SEEK_CLARIFICATION'] },
  { code: 'RC-11', label: 'Indeterminate requirement pending human verification', applies_to: ['SEEK_CLARIFICATION'] },
  { code: 'RC-12', label: 'Poor scan quality — legible copy requested', applies_to: ['SEEK_CLARIFICATION'] },
  { code: 'RC-20', label: 'Mandatory statutory requirement unmet on tier T0–T1 evidence', applies_to: ['MARK_NON_RESPONSIVE'] },
  { code: 'RC-21', label: 'Mandatory tender requirement unmet on tier T0–T1 evidence', applies_to: ['MARK_NON_RESPONSIVE'] },
  { code: 'RC-30', label: 'Bidder independence could not be established', applies_to: ['ESCALATE'] },
  { code: 'RC-31', label: 'Document integrity finding requires vigilance assessment', applies_to: ['ESCALATE'] },
];

export function buildLedger(): LedgerEntry[] {
  const events: Array<[LedgerEntry['event_type'], string, string | null, Record<string, string | number | boolean>]> = [
    ['REQ_SET_FROZEN', '2026-09-14T10:30:00+05:30', DEMO_TENDER_ID, { requirements: 18, hash_prefix: 'c81e72' }],
    ['FACT_WRITTEN', '2026-09-14T10:40:02+05:30', 'BDR-KAVERI', { source: 'gstn', tier: 'T1', rung: 1 }],
    ['FACT_WRITTEN', '2026-09-14T10:40:44+05:30', 'BDR-KAVERI', { source: 'digilocker', tier: 'T0', rung: 2 }],
    ['FACT_WRITTEN', '2026-09-14T10:41:19+05:30', 'BDR-STERLING', { source: 'mca21', tier: 'T1', rung: 1 }],
    ['SCORE_COMPUTED', '2026-09-14T10:42:08+05:30', 'BDR-KAVERI', { score: 88.4, coverage: 90.9 }],
    ['SCORE_COMPUTED', '2026-09-14T10:42:09+05:30', 'BDR-STERLING', { score: 94.2, coverage: 100 }],
    ['SCORE_COMPUTED', '2026-09-14T10:42:11+05:30', 'BDR-ANAND', { score: 93.1, coverage: 100 }],
  ];

  let prev = '0'.repeat(64);
  return events.map(([event_type, occurred_at, subject_id, payload], i) => {
    const entry_hash = demoDigest(`${prev}|${event_type}|${occurred_at}|${JSON.stringify(payload)}`);
    const row: LedgerEntry = {
      seq: i + 1,
      occurred_at,
      actor: event_type === 'REQ_SET_FROZEN' ? 'system:nyaya' : 'system:setu',
      event_type,
      subject_id,
      payload,
      prev_hash: prev,
      entry_hash,
    };
    prev = entry_hash;
    return row;
  });
}

export function buildTenders(): Tender[] {
  const centrepiece: Tender = {
    tender_id: DEMO_TENDER_ID,
    gem_bid_no: 'GeM/2026/B/4471299',
    title: 'Supply of centrifugal pumps',
    organisation: 'Chennai Petroleum Corporation Limited',
    unit: 'CPCL Manali',
    officer_name: OFFICER,
    bids_opened_at: AS_OF,
    closes_at: '2026-09-30T17:00:00+05:30',
    status: 'UNDER_EVALUATION',
    bidder_count: 9,
    exception_count: 5,
    requirement_set_hash: demoDigest('reqset:4471299'),
    estimated_value_inr: 84000000,
  };

  const others: Tender[] = [
    {
      tender_id: 'TND-4471188',
      gem_bid_no: 'GeM/2026/B/4471188',
      title: 'Heat exchanger tube bundles',
      organisation: 'Chennai Petroleum Corporation Limited',
      unit: 'CPCL Manali',
      officer_name: OFFICER,
      bids_opened_at: '2026-09-08T10:30:00+05:30',
      closes_at: '2026-09-24T17:00:00+05:30',
      status: 'UNDER_EVALUATION',
      bidder_count: 12,
      exception_count: 3,
      requirement_set_hash: demoDigest('reqset:4471188'),
      estimated_value_inr: 156000000,
    },
    {
      tender_id: 'TND-4470904',
      gem_bid_no: 'GeM/2026/B/4470904',
      title: 'Industrial safety footwear (rate contract)',
      organisation: 'Chennai Petroleum Corporation Limited',
      unit: 'CPCL Cauvery Basin',
      officer_name: 'A. Krishnamurthy',
      bids_opened_at: '2026-09-02T10:30:00+05:30',
      closes_at: '2026-09-18T17:00:00+05:30',
      status: 'DECIDED',
      bidder_count: 7,
      exception_count: 1,
      requirement_set_hash: demoDigest('reqset:4470904'),
      estimated_value_inr: 4200000,
    },
    {
      tender_id: 'TND-4470661',
      gem_bid_no: 'GeM/2026/B/4470661',
      title: 'Annual maintenance — instrumentation and control',
      organisation: 'Chennai Petroleum Corporation Limited',
      unit: 'CPCL Manali',
      officer_name: 'S. Iyer',
      bids_opened_at: '2026-08-26T10:30:00+05:30',
      closes_at: '2026-09-12T17:00:00+05:30',
      status: 'SEALED',
      bidder_count: 6,
      exception_count: 0,
      requirement_set_hash: demoDigest('reqset:4470661'),
      estimated_value_inr: 23500000,
    },
    {
      tender_id: 'TND-4472010',
      gem_bid_no: 'GeM/2026/B/4472010',
      title: 'Catalyst handling services',
      organisation: 'Chennai Petroleum Corporation Limited',
      unit: 'CPCL Manali',
      officer_name: OFFICER,
      bids_opened_at: '2026-09-13T10:30:00+05:30',
      closes_at: '2026-10-02T17:00:00+05:30',
      status: 'VERIFYING',
      bidder_count: 5,
      exception_count: 0,
      requirement_set_hash: demoDigest('reqset:4472010'),
      estimated_value_inr: 61000000,
    },
  ];

  return [centrepiece, ...others];
}

/* ------------------------------------------------------------------ */
/* Assembly                                                            */
/* ------------------------------------------------------------------ */

export interface Universe {
  tenders: Tender[];
  run: VerificationRun;
  bidders: BidderSummary[];
  dossiers: Record<string, Dossier>;
  graph: RelationshipGraph;
  ledger: LedgerEntry[];
  reasonCodes: ReasonCode[];
}

let cached: Universe | null = null;

export function universe(): Universe {
  if (cached) return cached;

  // Reset the counters so the world is byte-identical on every construction.
  factCounter = 0;
  assertionCounter = 0;

  const built: BuiltBidder[] = [
    buildHydroflow(),
    ...buildSterlingCluster(),
    buildKaveri(),
    buildAnand(),
    ...buildCleanBidders(),
  ];

  const dossiers: Record<string, Dossier> = {};
  for (const b of built) dossiers[b.summary.bidder_id] = b.dossier;

  cached = {
    tenders: buildTenders(),
    run: buildRun(),
    bidders: built.map((b) => b.summary).sort((a, b) => a.attention_rank - b.attention_rank),
    dossiers,
    graph: buildGraph(),
    ledger: buildLedger(),
    reasonCodes: REASON_CODES,
  };
  return cached;
}
