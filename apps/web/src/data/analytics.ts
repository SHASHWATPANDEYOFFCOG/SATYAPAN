/**
 * Operational and analytical demo data.
 *
 * Seeded and deterministic, like the rest of the universe. The numbers are
 * shaped to tell the truth about the domain rather than to look impressive:
 * cycle time falls but plateaus, coverage is dented by the EPFO outage in the
 * second week, and the fairness panel shows micro enterprises carrying a
 * measurably higher exception rate — because that is the real bias risk an
 * OCR-driven system introduces, and the product is supposed to surface it.
 */

import { rng } from '@/lib/seed';
import type { Point } from '@/components/charts/primitives';

export type RangeKey = '7D' | '30D' | '90D' | '1Y';

export const RANGES: RangeKey[] = ['7D', '30D', '90D', '1Y'];

const POINTS: Record<RangeKey, number> = { '7D': 7, '30D': 30, '90D': 90, '1Y': 52 };

/** Day/week index → a label the axis can show. */
export function rangeLabeller(range: RangeKey): (x: number) => string {
  const total = POINTS[range];
  return (x: number) => {
    if (range === '1Y') return `W${Math.round(x) + 1}`;
    const daysAgo = total - 1 - Math.round(x);
    const date = new Date('2026-09-14T00:00:00+05:30');
    date.setDate(date.getDate() - daysAgo);
    return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  };
}

function walk(
  seed: number,
  count: number,
  start: number,
  drift: number,
  volatility: number,
  floor: number,
  ceiling: number,
): Point[] {
  const r = rng(seed);
  const out: Point[] = [];
  let value = start;
  for (let i = 0; i < count; i++) {
    value += drift + (r.next() - 0.5) * volatility;
    value = Math.max(floor, Math.min(ceiling, value));
    out.push({ x: i, y: Number(value.toFixed(2)) });
  }
  return out;
}

/** Officer-minutes per bidder — the headline efficiency measure. */
export function cycleTimeSeries(range: RangeKey): { satyapan: Point[]; manual: Point[] } {
  const n = POINTS[range];
  return {
    satyapan: walk(11 + n, n, 19, -0.11, 2.4, 9.5, 26),
    manual: walk(23 + n, n, 58, -0.02, 3.2, 48, 68),
  };
}

/**
 * Weighted coverage. The dip is the EPFO degradation and the ESIC outage —
 * a real event with a visible cost, which is the point of plotting it.
 */
export function coverageSeries(range: RangeKey): Point[] {
  const n = POINTS[range];
  const base = walk(37 + n, n, 93, 0.02, 1.6, 84, 99);
  const dipStart = Math.floor(n * 0.55);
  return base.map((p, i) => {
    if (i >= dipStart && i < dipStart + Math.max(2, Math.floor(n * 0.12))) {
      return { ...p, y: Number((p.y - 7.5).toFixed(2)) };
    }
    return p;
  });
}

export function exceptionSeries(range: RangeKey): { raised: Point[]; resolved: Point[] } {
  const n = POINTS[range];
  return {
    raised: walk(53 + n, n, 14, -0.01, 5, 3, 28),
    resolved: walk(67 + n, n, 12, 0.01, 4.4, 2, 26),
  };
}

/** Source availability, as a percentage of runs answered at rung 1. */
export function availabilitySeries(range: RangeKey): { gstn: Point[]; epfo: Point[]; mca: Point[] } {
  const n = POINTS[range];
  const epfo = walk(83 + n, n, 96, -0.09, 3.4, 42, 99.6);
  return {
    gstn: walk(89 + n, n, 99.2, 0.005, 0.7, 96, 100),
    epfo,
    mca: walk(97 + n, n, 97.6, 0.01, 1.6, 90, 100),
  };
}

export interface ExceptionCategory {
  id: string;
  label: string;
  value: number;
  color: string;
  note: string;
}

export const EXCEPTION_CATEGORIES: ExceptionCategory[] = [
  {
    id: 'indeterminate',
    label: 'Could not be established',
    value: 318,
    color: 'var(--warning)',
    note: 'A source we could not reach — our limitation, not the bidder’s',
  },
  {
    id: 'document',
    label: 'Document integrity',
    value: 142,
    color: 'var(--saffron)',
    note: 'Forensic anomaly raised for officer inspection',
  },
  {
    id: 'knockout',
    label: 'Knock-out gate unmet',
    value: 96,
    color: 'var(--danger)',
    note: 'Established at tier T0–T1 on authoritative evidence',
  },
  {
    id: 'relationship',
    label: 'Independence not established',
    value: 41,
    color: 'var(--info)',
    note: 'Routed to vigilance; never affects a compliance score',
  },
  {
    id: 'cross-doc',
    label: 'Cross-document mismatch',
    value: 37,
    color: 'var(--accent)',
    note: 'The same field disagreeing across two documents',
  },
];

export interface FairnessRow {
  id: string;
  label: string;
  participation: number;
  exceptionRate: number;
  qualifyRate: number;
  /** Exemptions applied that the bidder never claimed. */
  reliefApplied: number;
}

/**
 * The dashboard the platform owner actually watches.
 *
 * A systematic gap here is a defect, not a finding about suppliers: it almost
 * certainly means extraction quality is being measured rather than compliance.
 */
export const FAIRNESS_ROWS: FairnessRow[] = [
  { id: 'micro', label: 'Micro', participation: 41.2, exceptionRate: 18.4, qualifyRate: 86.1, reliefApplied: 212 },
  { id: 'small', label: 'Small', participation: 28.7, exceptionRate: 12.9, qualifyRate: 89.8, reliefApplied: 168 },
  { id: 'medium', label: 'Medium', participation: 14.3, exceptionRate: 9.1, qualifyRate: 92.4, reliefApplied: 0 },
  { id: 'large', label: 'Large', participation: 11.1, exceptionRate: 7.4, qualifyRate: 94.0, reliefApplied: 0 },
  { id: 'startup', label: 'Startup (DPIIT)', participation: 4.7, exceptionRate: 14.2, qualifyRate: 88.3, reliefApplied: 57 },
];

export interface StateRow {
  id: string;
  label: string;
  bidders: number;
  mseShare: number;
  exceptionRate: number;
}

/**
 * Participation by state. Rendered as a schematic ranked view rather than a
 * geographic map: SATYAPAN has no verified boundary data, and drawing an
 * approximate map of India in a government tool would be worse than not
 * drawing one at all.
 */
export const STATE_ROWS: StateRow[] = [
  { id: 'TN', label: 'Tamil Nadu', bidders: 412, mseShare: 71.4, exceptionRate: 13.1 },
  { id: 'MH', label: 'Maharashtra', bidders: 388, mseShare: 64.2, exceptionRate: 11.8 },
  { id: 'GJ', label: 'Gujarat', bidders: 301, mseShare: 69.8, exceptionRate: 12.4 },
  { id: 'UP', label: 'Uttar Pradesh', bidders: 244, mseShare: 76.1, exceptionRate: 17.9 },
  { id: 'KA', label: 'Karnataka', bidders: 236, mseShare: 62.7, exceptionRate: 10.9 },
  { id: 'DL', label: 'Delhi', bidders: 198, mseShare: 58.3, exceptionRate: 9.7 },
  { id: 'WB', label: 'West Bengal', bidders: 154, mseShare: 73.9, exceptionRate: 16.2 },
  { id: 'RJ', label: 'Rajasthan', bidders: 121, mseShare: 78.4, exceptionRate: 18.6 },
];

/* ------------------------------------------------------------------ */
/* Alerts                                                              */
/* ------------------------------------------------------------------ */

export type AlertSeverity = 'CRITICAL' | 'WARNING' | 'INFO';
export type AlertStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
export type AlertKind = 'COMPLIANCE' | 'INTEGRITY' | 'PLATFORM';

export interface AlertRecord {
  id: string;
  severity: AlertSeverity;
  status: AlertStatus;
  /** Compliance items belong to the officer; integrity items to vigilance. */
  kind: AlertKind;
  title: string;
  detail: string;
  source: string;
  tenderId: string | null;
  bidderId: string | null;
  raisedAt: string;
  assignee: string | null;
  timeline: Array<{ at: string; actor: string; event: string }>;
}

export const ALERTS: AlertRecord[] = [
  {
    id: 'ALT-2841',
    severity: 'CRITICAL',
    status: 'OPEN',
    kind: 'INTEGRITY',
    title: 'Three bidders are not independent on shared evidence',
    detail:
      'Sterling Fluid Systems, Precision Hydro Systems and Coastal Pumpworks share a director (DIN 0289••), an EMD bank account and a submission fingerprint on GeM/2026/B/4471299.',
    source: 'DRISHTI',
    tenderId: 'TND-4471299',
    bidderId: 'BDR-STERLING',
    raisedAt: '2026-09-14T10:42:09+05:30',
    assignee: null,
    timeline: [
      { at: '2026-09-14T10:41:19+05:30', actor: 'SETU', event: 'MCA21 director records retrieved for 3 bidders' },
      { at: '2026-09-14T10:42:02+05:30', actor: 'DRISHTI', event: 'Community detected, modularity 0.71' },
      { at: '2026-09-14T10:42:09+05:30', actor: 'VIVEK', event: 'Integrity risk set to CRITICAL; routed to vigilance' },
    ],
  },
  {
    id: 'ALT-2840',
    severity: 'CRITICAL',
    status: 'OPEN',
    kind: 'COMPLIANCE',
    title: 'GSTIN cancelled before the bid submission date',
    detail:
      'Hydroflow Engineering Pvt Ltd — registration cancelled 02 Aug 2026, bids opened 14 Sep 2026. Established at tier T1 from the GSTN taxpayer search.',
    source: 'NYAYA · STAT.GST.ACTIVE v4',
    tenderId: 'TND-4471299',
    bidderId: 'BDR-HYDROFLOW',
    raisedAt: '2026-09-14T10:40:31+05:30',
    assignee: 'R. Menon',
    timeline: [
      { at: '2026-09-14T10:40:12+05:30', actor: 'SETU', event: 'GSTN responded at rung 1, tier T1' },
      { at: '2026-09-14T10:40:31+05:30', actor: 'NYAYA', event: 'Knock-out gate unmet on authoritative evidence' },
    ],
  },
  {
    id: 'ALT-2839',
    severity: 'WARNING',
    status: 'ACKNOWLEDGED',
    kind: 'COMPLIANCE',
    title: 'Turnover certificate shows signs of alteration',
    detail:
      'Kaveri Pumps & Systems — fusion tamper probability 0.62 localised to the amount field on page 3. The ITR states ₹4,20,00,000 against the certificate’s ₹42,00,00,000.',
    source: 'NETRA forensics',
    tenderId: 'TND-4471299',
    bidderId: 'BDR-KAVERI',
    raisedAt: '2026-09-14T10:41:50+05:30',
    assignee: 'R. Menon',
    timeline: [
      { at: '2026-09-14T10:41:33+05:30', actor: 'NETRA', event: 'Field extracted at confidence 0.91, tier T3' },
      { at: '2026-09-14T10:41:44+05:30', actor: 'NETRA', event: 'Error-level anomaly and font-metric break detected' },
      { at: '2026-09-14T10:41:50+05:30', actor: 'VIVEK', event: 'Raised as exception — T3 cannot assert a failure' },
      { at: '2026-09-14T11:02:14+05:30', actor: 'R. Menon', event: 'Acknowledged; clarification being drafted' },
    ],
  },
  {
    id: 'ALT-2838',
    severity: 'WARNING',
    status: 'OPEN',
    kind: 'PLATFORM',
    title: 'ESIC verification route unreachable',
    detail:
      'Unreachable since 09:14 IST. The adapter has dropped to rung 5 and queued a human verification task. Coverage on affected runs is reduced by roughly 4 points.',
    source: 'SETU · esic adapter',
    tenderId: null,
    bidderId: null,
    raisedAt: '2026-09-14T09:14:02+05:30',
    assignee: 'Platform',
    timeline: [
      { at: '2026-09-14T09:11:40+05:30', actor: 'SETU', event: 'Latency budget breached on 3 consecutive calls' },
      { at: '2026-09-14T09:14:02+05:30', actor: 'SETU', event: 'Circuit breaker opened; rung 1 skipped' },
      { at: '2026-09-14T09:14:02+05:30', actor: 'SETU', event: 'Human verification task queued with deep link' },
    ],
  },
  {
    id: 'ALT-2837',
    severity: 'WARNING',
    status: 'OPEN',
    kind: 'PLATFORM',
    title: 'EPFO establishment API degraded',
    detail:
      'Answering from rung 4 — the bidder-supplied ECR challan — instead of rung 1. Facts established from this source now carry tier T3 rather than T1, and the compliance score reflects that automatically.',
    source: 'SETU · epfo adapter',
    tenderId: null,
    bidderId: null,
    raisedAt: '2026-09-14T08:52:11+05:30',
    assignee: 'Platform',
    timeline: [
      { at: '2026-09-14T08:52:11+05:30', actor: 'SETU', event: 'Breaker half-open; degraded reason surfaced to officers' },
    ],
  },
  {
    id: 'ALT-2836',
    severity: 'INFO',
    status: 'RESOLVED',
    kind: 'COMPLIANCE',
    title: 'MSE relief applied that the bidder did not claim',
    detail:
      'Anand Engineering Works — prior-turnover and prior-experience criteria marked NOT_APPLICABLE under GFR 2017. Without the relief the bid would have been non-responsive.',
    source: 'NYAYA · ENTITLE.MSE.TURNOVER_RELIEF v2',
    tenderId: 'TND-4471299',
    bidderId: 'BDR-ANAND',
    raisedAt: '2026-09-14T10:42:11+05:30',
    assignee: 'R. Menon',
    timeline: [
      { at: '2026-09-14T10:42:11+05:30', actor: 'NYAYA', event: 'Entitlement rule matched before eligibility evaluation' },
      { at: '2026-09-14T11:15:00+05:30', actor: 'R. Menon', event: 'Reviewed and accepted; no action required' },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Activity                                                            */
/* ------------------------------------------------------------------ */

export interface ActivityItem {
  id: string;
  at: string;
  actor: string;
  action: string;
  subject: string;
  kind: 'decision' | 'run' | 'rule' | 'system';
}

export const ACTIVITY: ActivityItem[] = [
  { id: 'a1', at: '2026-09-14T11:15:00+05:30', actor: 'R. Menon', action: 'Accepted entitlement relief for', subject: 'Anand Engineering Works', kind: 'decision' },
  { id: 'a2', at: '2026-09-14T11:02:14+05:30', actor: 'R. Menon', action: 'Acknowledged tamper exception on', subject: 'Kaveri Pumps & Systems', kind: 'decision' },
  { id: 'a3', at: '2026-09-14T10:42:11+05:30', actor: 'VIVEK', action: 'Sealed verification run for', subject: 'GeM/2026/B/4471299', kind: 'run' },
  { id: 'a4', at: '2026-09-14T10:42:09+05:30', actor: 'DRISHTI', action: 'Routed a non-independence finding to vigilance on', subject: 'Sterling Fluid Systems', kind: 'run' },
  { id: 'a5', at: '2026-09-14T10:30:00+05:30', actor: 'NYAYA', action: 'Froze and hashed the requirement set for', subject: 'GeM/2026/B/4471299', kind: 'rule' },
  { id: 'a6', at: '2026-09-14T09:14:02+05:30', actor: 'SETU', action: 'Opened the circuit breaker on', subject: 'the ESIC adapter', kind: 'system' },
  { id: 'a7', at: '2026-09-13T16:48:00+05:30', actor: 'A. Krishnamurthy', action: 'Recorded a qualification decision on', subject: 'GeM/2026/B/4470904', kind: 'decision' },
  { id: 'a8', at: '2026-09-13T14:20:00+05:30', actor: 'S. Iyer', action: 'Activated rule version v4 of', subject: 'STAT.GST.ACTIVE', kind: 'rule' },
];

/* ------------------------------------------------------------------ */
/* Platform status                                                     */
/* ------------------------------------------------------------------ */

export interface ServiceStatus {
  id: string;
  label: string;
  state: 'OPERATIONAL' | 'DEGRADED' | 'OUTAGE';
  uptime90d: number;
  note: string;
}

export const SERVICES: ServiceStatus[] = [
  { id: 'api', label: 'API & orchestration', state: 'OPERATIONAL', uptime90d: 99.98, note: 'Median verification 2m 38s' },
  { id: 'netra', label: 'NETRA document intelligence', state: 'OPERATIONAL', uptime90d: 99.91, note: 'Extraction queue clear' },
  { id: 'drishti', label: 'DRISHTI entity resolution', state: 'OPERATIONAL', uptime90d: 99.95, note: 'Graph rebuilt 11:04 IST' },
  { id: 'nyaya', label: 'NYAYA rule engine', state: 'OPERATIONAL', uptime90d: 100, note: '312 rules active, 0 expiring' },
  { id: 'lekha', label: 'LEKHA ledger & vault', state: 'OPERATIONAL', uptime90d: 100, note: 'Chain verified to entry 184,220' },
  { id: 'setu', label: 'SETU integration fabric', state: 'DEGRADED', uptime90d: 98.42, note: '14 of 16 sources at rung 1' },
];

export interface Incident {
  id: string;
  at: string;
  title: string;
  resolvedAt: string | null;
  impact: string;
  updates: Array<{ at: string; text: string }>;
}

export const INCIDENTS: Incident[] = [
  {
    id: 'INC-118',
    at: '2026-09-14T09:14:02+05:30',
    title: 'ESIC verification route unreachable',
    resolvedAt: null,
    impact: 'ESIC facts fall to a queued human task. Coverage on affected runs reduced ~4 points. No run blocked.',
    updates: [
      { at: '2026-09-14T09:14:02+05:30', text: 'Breaker opened after three consecutive latency-budget breaches.' },
      { at: '2026-09-14T10:05:00+05:30', text: 'Upstream acknowledged a scheduled maintenance window overrunning.' },
      { at: '2026-09-14T11:30:00+05:30', text: 'Half-open probe still failing. Human tasks continue to queue normally.' },
    ],
  },
  {
    id: 'INC-117',
    at: '2026-09-14T08:52:11+05:30',
    title: 'EPFO establishment API degraded',
    resolvedAt: null,
    impact: 'EPFO facts answer from rung 4 at tier T3 instead of tier T1. Scores reflect the lower trust automatically.',
    updates: [
      { at: '2026-09-14T08:52:11+05:30', text: 'Latency above budget; adapter dropped to the ECR challan path.' },
    ],
  },
  {
    id: 'INC-116',
    at: '2026-09-09T14:02:00+05:30',
    title: 'MCA21 master data intermittent 502s',
    resolvedAt: '2026-09-09T16:41:00+05:30',
    impact: 'Company status facts briefly answered from a signed bidder-supplied PDF at tier T2.',
    updates: [
      { at: '2026-09-09T14:02:00+05:30', text: 'Elevated error rate detected on the MCA21 adapter.' },
      { at: '2026-09-09T16:41:00+05:30', text: 'Upstream recovered. Breaker closed; affected runs re-verified at tier T1.' },
    ],
  },
];
