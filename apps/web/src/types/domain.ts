/**
 * SATYAPAN domain contract.
 *
 * These types mirror the backend's OpenAPI 3.1 schema and are the single
 * source of truth for the frontend. When the backend ships, this file is
 * REPLACED by generated output (`openapi-typescript`) and nothing else
 * changes — which is why no component may define a domain shape locally.
 *
 * The invariants of the product live in these types on purpose:
 *   - `Assertion.fact_ids` is a non-empty tuple. A claim with no fact behind
 *     it is a contract violation, not a rendering edge case.
 *   - `RuleOutcome` is four-valued. INDETERMINATE ("we could not establish
 *     this") is structurally distinct from NOT_SATISFIED ("the bidder failed"),
 *     and NOT_APPLICABLE is frequently a positive — an entitlement exemption.
 *   - `ComplianceScore` cannot be constructed without its `coverage`. The two
 *     numbers travel together so no screen can show one without the other.
 */

/* ------------------------------------------------------------------ */
/* Trust                                                               */
/* ------------------------------------------------------------------ */

/** T0 cryptographically attested → T4 self-declaration only. */
export type TrustTier = 'T0' | 'T1' | 'T2' | 'T3' | 'T4';

/** The trust factor θ that multiplies into the compliance score. */
export const TRUST_FACTOR: Record<TrustTier, number> = {
  T0: 1.0,
  T1: 0.95,
  T2: 0.85,
  T3: 0.7,
  T4: 0.4,
};

/**
 * The asymmetry principle, expressed once, in code.
 * Only T0–T1 evidence carries enough authority to assert that a bidder has
 * failed a requirement. Everything below raises an exception for a human.
 * The bar to help a bidder is low; the bar to harm one is high.
 */
export function canAssertFailure(tier: TrustTier): boolean {
  return tier === 'T0' || tier === 'T1';
}

export const TIER_MEANING: Record<TrustTier, string> = {
  T0: 'Cryptographically attested',
  T1: 'Authoritative API',
  T2: 'Offline-verifiable artefact',
  T3: 'Extracted and forensically screened',
  T4: 'Self-declaration only',
};

/* ------------------------------------------------------------------ */
/* Rule evaluation                                                     */
/* ------------------------------------------------------------------ */

export type RuleOutcome =
  | 'SATISFIED'
  | 'NOT_SATISFIED'
  /** We could not establish this. Never styled as a failure. */
  | 'INDETERMINATE'
  /** Does not bind this bidder — usually an entitlement exemption. */
  | 'NOT_APPLICABLE';

export type RequirementClass =
  | 'MANDATORY_STATUTORY'
  | 'MANDATORY_TENDER'
  | 'MANDATORY_IF_CLAIMED'
  | 'SCORING'
  | 'INFORMATIONAL'
  | 'ENTITLEMENT';

export type RiskLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';

export type Recommendation =
  | 'PROCEED'
  | 'REVIEW_REQUIRED'
  | 'SEEK_CLARIFICATION'
  | 'NON_RESPONSIVE'
  | 'ESCALATE';

/* ------------------------------------------------------------------ */
/* Evidence                                                            */
/* ------------------------------------------------------------------ */

/** Normalised 0–1, origin top-left. Mandatory on every extracted field. */
export type BBox = readonly [x0: number, y0: number, x1: number, y1: number];

export interface EvidenceRef {
  evidence_uri: string;
  evidence_sha256: string;
  /** Server time, never client time — an audit turns on when a portal spoke. */
  retrieved_at: string;
  source_id: string;
  adapter: string;
  /** Which rung of the degradation ladder actually answered. */
  rung: 1 | 2 | 3 | 4 | 5;
  tier: TrustTier;
  /** Shown verbatim to the officer when the run degraded. */
  degraded_reason?: string | null;
}

export interface ExtractedField {
  field_id: string;
  doc_id: string;
  field: string;
  /** Exactly as it appears on the page. */
  raw: string;
  /** Typed and canonicalised: "₹4,20,00,000" → 42000000. */
  normalised: string | number | null;
  page: number;
  /** Invariant: never null. There is no path to the officer without a location. */
  bbox: BBox;
  /** Calibrated, not raw softmax. */
  confidence: number;
  extractor: string;
}

export interface ForensicDetector {
  id: string;
  label: string;
  /** Contribution to the fusion probability. */
  contribution: number;
}

export interface ForensicReport {
  doc_id: string;
  /** Calibrated fusion over the seven detectors — never a verdict. */
  tamper_probability: number;
  detectors: ForensicDetector[];
  signature_present: boolean;
  /** Region of the page the fusion localises, if any. */
  heat_region?: BBox | null;
}

/** The single most persuasive item in the drill-down. */
export interface CrossDocCheck {
  field: string;
  observations: Array<{
    doc_id: string;
    doc_label: string;
    page: number;
    value_display: string;
  }>;
  note: string;
}

export interface SatyapanDocument {
  doc_id: string;
  bidder_id: string;
  /** e.g. "CA turnover certificate", "ITR acknowledgement". */
  label: string;
  doc_type: string;
  pages: number;
  /** Present in live mode. Absent in demo mode, where a facsimile renders. */
  file_uri?: string | null;
  issued_on?: string | null;
  born_digital: boolean;
}

/* ------------------------------------------------------------------ */
/* Assertions and dossiers                                             */
/* ------------------------------------------------------------------ */

export interface Fact {
  fact_id: string;
  fact_type: string;
  value_display: string;
  valid_from: string;
  valid_to: string | null;
  evidence: EvidenceRef;
  confidence: number;
  /** Set when the fact came from a document read rather than a source pull. */
  field_id?: string | null;
}

/**
 * One line of the officer's dossier.
 *
 * `fact_ids` is typed as a non-empty tuple deliberately: a response carrying
 * an assertion with an empty `fact_ids` is a contract violation on the backend
 * and fails the fixture invariant test here.
 */
export interface Assertion {
  assertion_id: string;
  claim: string;
  outcome: RuleOutcome;
  rule_id: string;
  rule_version: number;
  requirement_class: RequirementClass;
  /** Relative weight within the tender, 1–10. */
  weight: number;
  fact_ids: [string, ...string[]];
  tier: TrustTier;
  evidence_uris: [string, ...string[]];
  evidence_hashes: [string, ...string[]];
  retrieved_at: string;
  /** The legal instrument this requirement derives from. */
  authority?: string | null;
  /** Human-authored explain string, filled from facts. Never model-written. */
  explanation: string;
  /** Set on NOT_APPLICABLE where an entitlement removed the requirement. */
  exemption?: {
    instrument: string;
    claimed_by_bidder: boolean;
  } | null;
  /** Set on INDETERMINATE: what we could not reach, and what is queued. */
  indeterminate_reason?: string | null;
  /** True when this requirement is a knock-out gate. */
  knock_out: boolean;
}

/**
 * Compliance and coverage are one object because they must never be separated
 * on screen. A bidder at CS 91 / coverage 98 and one at CS 91 / coverage 62 are
 * in completely different situations, and the officer must see which.
 */
export interface ComplianceScore {
  /** 0–100, weighted by trust factor and recency. */
  score: number;
  /** 0–100. The weighted share of requirements we could actually determine. */
  coverage: number;
  /** 5th–95th percentile band from Monte-Carlo over T3 field confidences. */
  interval: readonly [low: number, high: number];
  numerator: number;
  denominator: number;
}

export interface RiskContribution {
  feature: string;
  /** SHAP contribution. The officer never sees a bare number. */
  shap: number;
  /** Where the evidence for this contribution lives. */
  fact_id?: string | null;
}

export interface RiskAssessment {
  level: RiskLevel;
  probability: number;
  contributions: RiskContribution[];
}

export type FlagKind =
  | 'KNOCK_OUT'
  | 'CLUSTER'
  | 'TAMPER_SUSPECTED'
  | 'EXEMPTION_APPLIED'
  | 'INDETERMINATE'
  | 'DEGRADED_SOURCE';

export interface Flag {
  kind: FlagKind;
  /** Already localised by the backend; rendered verbatim. */
  label: string;
  detail: string;
}

export interface Exception {
  exception_id: string;
  assertion_id: string;
  severity: 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW';
  title: string;
  detail: string;
  /** Ranked by expected decision impact, not by score. */
  rank: number;
  /** True when officer input would resolve an INDETERMINATE. */
  resolvable_by_officer: boolean;
}

export interface BidderSummary {
  bidder_id: string;
  legal_name: string;
  enterprise_class: 'MICRO' | 'SMALL' | 'MEDIUM' | 'LARGE' | 'STARTUP';
  gstin: string;
  pan_masked: string;
  udyam?: string | null;
  compliance: ComplianceScore;
  risk: RiskAssessment;
  flags: Flag[];
  recommendation: Recommendation;
  /** The one primary action offered on the queue row. */
  primary_action: 'REVIEW' | 'ESCALATE' | 'INSPECT' | 'QUALIFY' | 'OPEN';
  /** Rank in the "needs your attention" queue: decision impact, not score. */
  attention_rank: number;
  /** Set when DRISHTI placed this bidder in a non-independence cluster. */
  cluster_id?: string | null;
  decision?: OfficerDecision | null;
}

export interface Dossier {
  run_id: string;
  tender_id: string;
  bidder: BidderSummary;
  /** Evaluated as of this instant — the bid submission time, not "now". */
  as_of: string;
  assertions: Assertion[];
  exceptions: Exception[];
  facts: Record<string, Fact>;
  documents: SatyapanDocument[];
  cross_doc_checks: CrossDocCheck[];
  /** The officer's brief. Every sentence traces to a rule id and a fact id. */
  brief: string[];
}

/* ------------------------------------------------------------------ */
/* Tenders and runs                                                    */
/* ------------------------------------------------------------------ */

export interface Tender {
  tender_id: string;
  /** The GeM bid number as printed on the tender. */
  gem_bid_no: string;
  title: string;
  organisation: string;
  unit: string;
  officer_name: string;
  bids_opened_at: string;
  closes_at: string;
  status: 'DRAFT' | 'VERIFYING' | 'UNDER_EVALUATION' | 'DECIDED' | 'SEALED';
  bidder_count: number;
  exception_count: number;
  /** Hash of the frozen requirement set, written before any bid was read. */
  requirement_set_hash: string;
  estimated_value_inr: number;
}

export type SourceStatus = 'OK' | 'DEGRADED' | 'UNREACHABLE' | 'PENDING' | 'HUMAN_TASK';

export interface SourceHealth {
  source_id: string;
  label: string;
  status: SourceStatus;
  /** Which rung is currently answering. */
  rung: 1 | 2 | 3 | 4 | 5;
  tier: TrustTier;
  breaker: 'CLOSED' | 'HALF_OPEN' | 'OPEN';
  latency_ms: number | null;
  /** Shown verbatim to the officer. Never a log line. */
  degraded_reason?: string | null;
  queued_human_tasks: number;
}

export interface VerificationRun {
  run_id: string;
  tender_id: string;
  status: 'QUEUED' | 'RUNNING' | 'COMPLETE' | 'PARTIAL';
  started_at: string;
  completed_at: string | null;
  elapsed_ms: number;
  sources: SourceHealth[];
  /** Weighted coverage across the whole run. */
  coverage: number;
  bidders_total: number;
  bidders_done: number;
}

/** A delta on the SSE stream. The view never repaints wholesale on a tick. */
export type RunEvent =
  | { type: 'source'; run_id: string; source: SourceHealth }
  | { type: 'bidder'; run_id: string; bidder_id: string; done: number }
  | { type: 'coverage'; run_id: string; coverage: number }
  | { type: 'status'; run_id: string; status: VerificationRun['status']; elapsed_ms: number };

/* ------------------------------------------------------------------ */
/* Decisions and the ledger                                            */
/* ------------------------------------------------------------------ */

export type DecisionAction = 'QUALIFY' | 'SEEK_CLARIFICATION' | 'MARK_NON_RESPONSIVE' | 'ESCALATE';

export interface ReasonCode {
  code: string;
  label: string;
  applies_to: DecisionAction[];
}

export interface OfficerDecision {
  decision_id: string;
  tender_id: string;
  bidder_id: string;
  action: DecisionAction;
  /** Mandatory. A decision cannot be recorded without one. */
  reason_code: string;
  justification: string;
  officer: string;
  decided_at: string;
  /** The exact evidence set the decision was taken against. */
  evidence_hashes: string[];
  ledger_seq: number;
}

export interface LedgerEntry {
  seq: number;
  occurred_at: string;
  actor: string;
  event_type:
    | 'REQ_SET_FROZEN'
    | 'FACT_WRITTEN'
    | 'SCORE_COMPUTED'
    | 'DOSSIER_VIEWED'
    | 'GRAPH_VIEWED'
    | 'DECISION_MADE'
    | 'RULE_ACTIVATED';
  subject_id: string | null;
  /** Hashes and metadata only. Never personal data. */
  payload: Record<string, string | number | boolean>;
  prev_hash: string;
  entry_hash: string;
}

/* ------------------------------------------------------------------ */
/* Relationship graph (DRISHTI)                                        */
/* ------------------------------------------------------------------ */

export type EdgeWeight = 'VERY_HIGH' | 'HIGH' | 'MODERATE' | 'WEAK';

export interface GraphNode {
  id: string;
  kind: 'BIDDER' | 'ATTRIBUTE';
  label: string;
  /** For attribute nodes: DIN, BANK_ACCOUNT, ADDRESS, SIGNATORY, IP, AUDITOR. */
  attribute_type?: string;
  cluster_id?: string | null;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  weight: EdgeWeight;
  signal: string;
  /** The two source records that produced this edge, shown side by side. */
  records: Array<{ source_id: string; label: string; value: string; retrieved_at: string }>;
}

export interface RelationshipGraph {
  tender_id: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  clusters: Array<{
    cluster_id: string;
    bidder_ids: string[];
    modularity: number;
    /** Never the word "collusion". These bidders are not independent. */
    summary: string;
  }>;
}
