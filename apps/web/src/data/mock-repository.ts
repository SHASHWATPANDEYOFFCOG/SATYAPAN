/**
 * The demo-mode repository.
 *
 * Replace this mock repository with the production API client — the interface
 * is the contract, and nothing above this file knows which implementation is
 * running.
 *
 * Two behaviours here are deliberate rather than convenient:
 *   - latency is simulated, so skeletons and loading states are exercised in
 *     development rather than only in production;
 *   - the SSE stream is simulated as *deltas over time*, including one source
 *     degrading to a lower rung and one falling through to a human task, so
 *     the live pipeline is shown doing the thing the architecture claims.
 */

import type {
  BidderSummary,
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
} from '@/types/domain';
import type { DecisionInput, SatyapanRepository } from './repository';
import { RepositoryError } from './repository';
import {
  DEMO_FIELDS,
  DEMO_FORENSICS,
  DEMO_TENDER_ID,
  OFFICER,
  universe,
} from './universe';
import { demoDigest } from '@/lib/seed';

function delay<T>(value: T, ms: number): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

/** Mutable demo state: decisions and ledger entries the officer creates. */
const decisions = new Map<string, OfficerDecision>();
let extraLedger: LedgerEntry[] = [];

export class MockRepository implements SatyapanRepository {
  async getTenders(): Promise<Tender[]> {
    return delay(universe().tenders, 180);
  }

  async getTender(tenderId: string): Promise<Tender> {
    const found = universe().tenders.find((t) => t.tender_id === tenderId);
    if (!found) {
      throw new RepositoryError(
        'TENDER_NOT_FOUND',
        `No tender with id ${tenderId}.`,
        'Check the tender list, or search by GeM bid number.',
      );
    }
    return delay(found, 140);
  }

  async getRun(tenderId: string): Promise<VerificationRun> {
    const run = universe().run;
    if (tenderId !== DEMO_TENDER_ID) {
      // Other tenders exist but carry no authored run in the demo universe.
      return delay({ ...run, tender_id: tenderId }, 160);
    }
    return delay(run, 160);
  }

  /**
   * A deterministic replay of a verification run as a delta stream.
   * Nothing here repaints a view: each event names exactly what changed.
   */
  subscribeRun(tenderId: string, onEvent: (event: RunEvent) => void): () => void {
    const run = universe().run;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let cancelled = false;

    const emit = (event: RunEvent, at: number): void => {
      timers.push(
        setTimeout(() => {
          if (!cancelled) onEvent(event);
        }, at),
      );
    };

    // Sources resolve in a staggered order, as a real fan-out does.
    run.sources.forEach((source, i) => {
      const at = 400 + i * 220;
      if (source.source_id === 'epfo') {
        // Rung 1 fails, the breaker half-opens, the adapter drops to rung 4
        // and the fact's trust tier falls with it. The run does not block.
        emit(
          {
            type: 'source',
            run_id: run.run_id,
            source: { ...source, status: 'PENDING', rung: 1, tier: 'T1', breaker: 'CLOSED', degraded_reason: null },
          },
          at,
        );
        emit({ type: 'source', run_id: run.run_id, source }, at + 1400);
      } else if (source.source_id === 'esic') {
        emit(
          {
            type: 'source',
            run_id: run.run_id,
            source: { ...source, status: 'PENDING', rung: 1, tier: 'T1', breaker: 'CLOSED', queued_human_tasks: 0, degraded_reason: null },
          },
          at,
        );
        emit({ type: 'source', run_id: run.run_id, source }, at + 2100);
      } else {
        emit(
          { type: 'source', run_id: run.run_id, source: { ...source, status: 'PENDING', latency_ms: null } },
          at,
        );
        emit({ type: 'source', run_id: run.run_id, source }, at + 700 + (i % 4) * 180);
      }
    });

    const bidders = universe().bidders;
    bidders.forEach((b, i) => {
      emit(
        { type: 'bidder', run_id: run.run_id, bidder_id: b.bidder_id, done: i + 1 },
        900 + i * 340,
      );
    });

    [62, 74, 83, 88, 91].forEach((coverage, i) => {
      emit({ type: 'coverage', run_id: run.run_id, coverage }, 1200 + i * 600);
    });

    emit({ type: 'status', run_id: run.run_id, status: 'COMPLETE', elapsed_ms: run.elapsed_ms }, 4600);

    void tenderId;
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }

  async getBidders(tenderId: string): Promise<BidderSummary[]> {
    if (tenderId !== DEMO_TENDER_ID) return delay([], 150);
    const list = universe().bidders.map((b) => {
      const decision = decisions.get(`${tenderId}:${b.bidder_id}`);
      return decision ? { ...b, decision } : b;
    });
    return delay(list, 220);
  }

  async getDossier(tenderId: string, bidderId: string): Promise<Dossier> {
    const found = universe().dossiers[bidderId];
    if (!found) {
      throw new RepositoryError(
        'DOSSIER_NOT_FOUND',
        `No dossier for bidder ${bidderId} in ${tenderId}.`,
        'Return to the tender and pick a bidder from the queue.',
      );
    }
    const decision = decisions.get(`${tenderId}:${bidderId}`);
    const dossier = decision
      ? { ...found, bidder: { ...found.bidder, decision } }
      : found;
    return delay(dossier, 200);
  }

  async getDocumentFields(docId: string): Promise<ExtractedField[]> {
    return delay(DEMO_FIELDS[docId] ?? [], 160);
  }

  async getDocumentForensics(docId: string): Promise<ForensicReport | null> {
    return delay(DEMO_FORENSICS[docId] ?? null, 180);
  }

  async getGraph(tenderId: string): Promise<RelationshipGraph> {
    await this.recordView(tenderId, 'GRAPH_VIEWED');
    return delay(universe().graph, 320);
  }

  async getSourceHealth(): Promise<SourceHealth[]> {
    return delay(universe().run.sources, 150);
  }

  async getReasonCodes(): Promise<ReasonCode[]> {
    return delay(universe().reasonCodes, 80);
  }

  async postDecision(input: DecisionInput): Promise<OfficerDecision> {
    // The invariant, enforced at the seam rather than trusted to the form.
    if (!input.reason_code) {
      throw new RepositoryError(
        'REASON_CODE_REQUIRED',
        'A decision cannot be recorded without a reason code.',
        'Select a reason code and add a short justification.',
      );
    }
    const seq = universe().ledger.length + extraLedger.length + 1;
    const decidedAt = new Date().toISOString();
    const decision: OfficerDecision = {
      decision_id: `DEC-${demoDigest(`${input.bidder_id}:${decidedAt}`).slice(0, 10)}`,
      tender_id: input.tender_id,
      bidder_id: input.bidder_id,
      action: input.action,
      reason_code: input.reason_code,
      justification: input.justification,
      officer: OFFICER,
      decided_at: decidedAt,
      evidence_hashes: input.evidence_hashes,
      ledger_seq: seq,
    };
    decisions.set(`${input.tender_id}:${input.bidder_id}`, decision);

    const prev = [...universe().ledger, ...extraLedger].at(-1);
    const prevHash = prev?.entry_hash ?? '0'.repeat(64);
    extraLedger = [
      ...extraLedger,
      {
        seq,
        occurred_at: decidedAt,
        actor: OFFICER,
        event_type: 'DECISION_MADE',
        subject_id: input.bidder_id,
        payload: {
          action: input.action,
          reason_code: input.reason_code,
          evidence_count: input.evidence_hashes.length,
        },
        prev_hash: prevHash,
        entry_hash: demoDigest(`${prevHash}|DECISION_MADE|${decidedAt}|${input.action}`),
      },
    ];

    return delay(decision, 260);
  }

  async getLedger(tenderId: string): Promise<LedgerEntry[]> {
    void tenderId;
    return delay([...universe().ledger, ...extraLedger], 200);
  }

  async recordView(subjectId: string, kind: 'DOSSIER_VIEWED' | 'GRAPH_VIEWED'): Promise<void> {
    const prev = [...universe().ledger, ...extraLedger].at(-1);
    const prevHash = prev?.entry_hash ?? '0'.repeat(64);
    const occurredAt = new Date().toISOString();
    extraLedger = [
      ...extraLedger,
      {
        seq: universe().ledger.length + extraLedger.length + 1,
        occurred_at: occurredAt,
        actor: OFFICER,
        event_type: kind,
        subject_id: subjectId,
        payload: { subject: subjectId },
        prev_hash: prevHash,
        entry_hash: demoDigest(`${prevHash}|${kind}|${occurredAt}|${subjectId}`),
      },
    ];
  }
}

/** Test hook: the demo's mutable state must not leak between test cases. */
export function __resetDemoState(): void {
  decisions.clear();
  extraLedger = [];
}
