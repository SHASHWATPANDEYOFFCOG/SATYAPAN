/**
 * The repository seam.
 *
 * Every data access in the application goes through this interface. There are
 * two implementations — a mock backed by the seeded demo universe, and a live
 * one backed by the generated API client — and a single environment flag picks
 * between them. Flipping `VITE_DATA_MODE` from `demo` to `live` changes no
 * screen, no component and no type. This is the same runtime-mode discipline
 * the backend applies to its source adapters, applied to the frontend.
 */

import type {
  Dossier,
  ExtractedField,
  ForensicReport,
  LedgerEntry,
  OfficerDecision,
  ReasonCode,
  RelationshipGraph,
  RunEvent,
  SourceHealth,
  Tender,
  VerificationRun,
  BidderSummary,
  DecisionAction,
} from '@/types/domain';

export interface DecisionInput {
  tender_id: string;
  bidder_id: string;
  action: DecisionAction;
  /** Mandatory. The repository rejects a decision without one. */
  reason_code: string;
  justification: string;
  evidence_hashes: string[];
}

export interface SatyapanRepository {
  getTenders(): Promise<Tender[]>;
  getTender(tenderId: string): Promise<Tender>;

  getRun(tenderId: string): Promise<VerificationRun>;
  /** Deltas, never full snapshots. Returns an unsubscribe function. */
  subscribeRun(tenderId: string, onEvent: (event: RunEvent) => void): () => void;

  getBidders(tenderId: string): Promise<BidderSummary[]>;
  getDossier(tenderId: string, bidderId: string): Promise<Dossier>;

  getDocumentFields(docId: string): Promise<ExtractedField[]>;
  getDocumentForensics(docId: string): Promise<ForensicReport | null>;

  /** Viewing the graph is itself a logged event. */
  getGraph(tenderId: string): Promise<RelationshipGraph>;

  getSourceHealth(): Promise<SourceHealth[]>;

  getReasonCodes(): Promise<ReasonCode[]>;
  postDecision(input: DecisionInput): Promise<OfficerDecision>;

  getLedger(tenderId: string): Promise<LedgerEntry[]>;
  /** Records a read. Dossier and graph views are ledger entries too. */
  recordView(subjectId: string, kind: 'DOSSIER_VIEWED' | 'GRAPH_VIEWED'): Promise<void>;
}

export class RepositoryError extends Error {
  constructor(
    /** Maps to the API's typed error envelope. Never a stack trace. */
    readonly code: string,
    message: string,
    /** What the officer can do about it. */
    readonly recovery?: string,
  ) {
    super(message);
    this.name = 'RepositoryError';
  }
}
