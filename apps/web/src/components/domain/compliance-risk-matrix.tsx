'use client';

import type { BidderSummary, RiskLevel } from '@/types/domain';
import { cn } from '@/lib/cn';

/**
 * The Compliance × Risk matrix — the product's decision surface.
 *
 * Two axes, never one blended percentage. A single merged number would place a
 * bidder with flawless paperwork and a shared bank account with two co-bidders
 * somewhere in the middle, indistinguishable from an honest supplier with a
 * missing EPFO challan. The top-right cell is the point of the whole diagram:
 * forged documents are cleaner than real ones, so the perfect-looking bidder in
 * a high-risk band is the one worth looking at.
 *
 * Cell colour encodes the recommended ACTION, not a verdict — and every cell
 * is captioned with that action in words, so the matrix survives monochrome.
 */

export const COMPLIANCE_BANDS = [
  { id: 'b0', label: '< 60', min: -Infinity, max: 60 },
  { id: 'b1', label: '60–79', min: 60, max: 80 },
  { id: 'b2', label: '80–92', min: 80, max: 92.0001 },
  { id: 'b3', label: '> 92', min: 92.0001, max: Infinity },
] as const;

/** Top row is the most severe, so the dangerous quadrant sits top-right. */
export const RISK_ROWS: RiskLevel[] = ['CRITICAL', 'HIGH', 'MODERATE', 'LOW'];

type CellTone = 'proceed' | 'clarify' | 'review' | 'escalate' | 'vigilance' | 'quiet';

interface CellSpec {
  action: string;
  tone: CellTone;
}

/** action wording per cell, read as [risk][band]. */
const CELLS: Record<RiskLevel, CellSpec[]> = {
  CRITICAL: [
    { action: 'Escalate', tone: 'escalate' },
    { action: 'Escalate', tone: 'escalate' },
    { action: 'Dangerous quadrant', tone: 'vigilance' },
    { action: 'Escalate to vigilance', tone: 'vigilance' },
  ],
  HIGH: [
    { action: 'Review', tone: 'review' },
    { action: 'Review', tone: 'review' },
    { action: 'Documents perfect, relationships wrong', tone: 'escalate' },
    { action: 'Escalate', tone: 'escalate' },
  ],
  MODERATE: [
    { action: 'Seek clarification', tone: 'clarify' },
    { action: 'Seek clarification', tone: 'clarify' },
    { action: 'Review exceptions', tone: 'review' },
    { action: 'Review exceptions', tone: 'review' },
  ],
  LOW: [
    { action: 'Non-responsive, low concern', tone: 'quiet' },
    { action: 'Shortfall letter', tone: 'clarify' },
    { action: 'Clear with review', tone: 'proceed' },
    { action: 'Clear to proceed', tone: 'proceed' },
  ],
};

const TONE_CLASS: Record<CellTone, string> = {
  proceed: 'bg-[var(--cell-proceed)] text-text-primary',
  clarify: 'bg-[var(--cell-clarify)] text-text-primary',
  review: 'bg-[var(--cell-review)] text-text-primary',
  escalate: 'bg-[var(--cell-escalate)] text-text-primary',
  vigilance: 'bg-[var(--cell-vigilance)] text-[var(--cell-vigilance-fg)]',
  quiet: 'bg-[var(--cell-empty)] text-text-muted',
};

export function bandOf(score: number): number {
  return COMPLIANCE_BANDS.findIndex((b) => score >= b.min && score < b.max);
}

export interface MatrixSelection {
  risk: RiskLevel;
  band: number;
}

export function ComplianceRiskMatrix({
  bidders,
  selection,
  onSelect,
  className,
}: {
  bidders: BidderSummary[];
  selection: MatrixSelection | null;
  /** Clicking a cell filters the queue; clicking it again clears the filter. */
  onSelect: (selection: MatrixSelection | null) => void;
  className?: string;
}): JSX.Element {
  const counts = new Map<string, number>();
  for (const b of bidders) {
    const band = bandOf(b.compliance.score);
    const key = `${b.risk.level}:${band}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const escalationCount = bidders.filter(
    (b) => b.risk.level === 'CRITICAL' || b.risk.level === 'HIGH',
  ).length;

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <table className="w-full border-separate border-spacing-1">
        <caption className="sr-only">
          Bidders plotted by compliance score against integrity risk. Each cell names the
          recommended action and the number of bidders in it.
        </caption>
        <thead>
          <tr>
            <th scope="col" className="w-14" />
            {COMPLIANCE_BANDS.map((band) => (
              <th
                key={band.id}
                scope="col"
                className="pb-1 text-center font-mono text-caption font-normal text-text-faint"
              >
                {band.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {RISK_ROWS.map((risk) => (
            <tr key={risk}>
              <th
                scope="row"
                className="pr-1 text-right align-middle font-mono text-caption font-normal text-text-faint"
              >
                {risk.slice(0, 4)}
              </th>
              {COMPLIANCE_BANDS.map((band, bandIndex) => {
                const spec = CELLS[risk][bandIndex]!;
                const count = counts.get(`${risk}:${bandIndex}`) ?? 0;
                const active = selection?.risk === risk && selection.band === bandIndex;
                const occupied = count > 0;
                return (
                  <td key={band.id} className="p-0">
                    <button
                      type="button"
                      disabled={!occupied}
                      aria-pressed={active}
                      onClick={() => onSelect(active ? null : { risk, band: bandIndex })}
                      title={`${spec.action} — ${count} bidder${count === 1 ? '' : 's'}`}
                      className={cn(
                        'flex h-11 w-full flex-col items-center justify-center rounded-sm border text-caption transition-all duration-fast',
                        TONE_CLASS[spec.tone],
                        occupied
                          ? 'cursor-pointer border-transparent hover:border-line-stronger'
                          : 'cursor-default border-transparent opacity-35',
                        active && 'outline outline-2 outline-offset-1 outline-accent',
                      )}
                    >
                      <span className="tabular text-body font-semibold leading-none">
                        {occupied ? count : ''}
                      </span>
                      <span className="sr-only">
                        {spec.action}. Risk {risk}, compliance {band.label}. {count} bidders.
                      </span>
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <p className="text-caption text-text-muted">
        {escalationCount > 0 ? (
          <>
            <span className="tabular font-semibold text-danger">{escalationCount}</span>{' '}
            {escalationCount === 1 ? 'bidder sits' : 'bidders sit'} in the escalation quadrant —
            high compliance, high integrity risk.
          </>
        ) : (
          'No bidder sits in the escalation quadrant.'
        )}
      </p>
    </div>
  );
}
