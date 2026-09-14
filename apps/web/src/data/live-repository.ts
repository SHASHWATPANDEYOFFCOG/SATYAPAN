/**
 * The live-mode repository.
 *
 * Same interface, real backend. Every method maps one-to-one onto the API
 * surface in the dossier's Appendix D, which is why switching modes changes
 * no screen. When the backend's OpenAPI document is published, the hand-rolled
 * `request` helper below is replaced by the generated client and the method
 * bodies stay as they are.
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

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api/v1';
const SSE = process.env.NEXT_PUBLIC_SSE_URL ?? `${BASE}/verifications/stream`;

interface ApiErrorEnvelope {
  code?: string;
  message?: string;
  recovery?: string;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      ...init,
    });
  } catch {
    throw new RepositoryError(
      'NETWORK_UNAVAILABLE',
      'Could not reach the SATYAPAN service.',
      'Check your connection to the departmental network, then retry.',
    );
  }

  if (!response.ok) {
    let envelope: ApiErrorEnvelope = {};
    try {
      envelope = (await response.json()) as ApiErrorEnvelope;
    } catch {
      // A non-JSON error body is still an error; never surface its contents.
    }
    throw new RepositoryError(
      envelope.code ?? `HTTP_${response.status}`,
      envelope.message ?? 'The request could not be completed.',
      envelope.recovery,
    );
  }

  return (await response.json()) as T;
}

export class LiveRepository implements SatyapanRepository {
  getTenders(): Promise<Tender[]> {
    return request<Tender[]>('/tenders');
  }

  getTender(tenderId: string): Promise<Tender> {
    return request<Tender>(`/tenders/${encodeURIComponent(tenderId)}`);
  }

  getRun(tenderId: string): Promise<VerificationRun> {
    return request<VerificationRun>(`/tenders/${encodeURIComponent(tenderId)}/verifications/latest`);
  }

  subscribeRun(tenderId: string, onEvent: (event: RunEvent) => void): () => void {
    const source = new EventSource(`${SSE}?tender_id=${encodeURIComponent(tenderId)}`, {
      withCredentials: true,
    });
    const handler = (event: MessageEvent<string>): void => {
      try {
        onEvent(JSON.parse(event.data) as RunEvent);
      } catch {
        // A malformed delta is dropped rather than repainting the view.
      }
    };
    source.addEventListener('message', handler);
    return () => {
      source.removeEventListener('message', handler);
      source.close();
    };
  }

  getBidders(tenderId: string): Promise<BidderSummary[]> {
    return request<BidderSummary[]>(`/tenders/${encodeURIComponent(tenderId)}/bidders`);
  }

  getDossier(tenderId: string, bidderId: string): Promise<Dossier> {
    return request<Dossier>(
      `/tenders/${encodeURIComponent(tenderId)}/bidders/${encodeURIComponent(bidderId)}/dossier`,
    );
  }

  getDocumentFields(docId: string): Promise<ExtractedField[]> {
    return request<ExtractedField[]>(`/documents/${encodeURIComponent(docId)}/fields`);
  }

  getDocumentForensics(docId: string): Promise<ForensicReport | null> {
    return request<ForensicReport | null>(`/documents/${encodeURIComponent(docId)}/forensics`);
  }

  getGraph(tenderId: string): Promise<RelationshipGraph> {
    return request<RelationshipGraph>(`/tenders/${encodeURIComponent(tenderId)}/graph`);
  }

  getSourceHealth(): Promise<SourceHealth[]> {
    return request<SourceHealth[]>('/admin/sources/health');
  }

  getReasonCodes(): Promise<ReasonCode[]> {
    return request<ReasonCode[]>('/reason-codes');
  }

  postDecision(input: DecisionInput): Promise<OfficerDecision> {
    return request<OfficerDecision>('/decisions', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  getLedger(tenderId: string): Promise<LedgerEntry[]> {
    return request<LedgerEntry[]>(`/tenders/${encodeURIComponent(tenderId)}/ledger`);
  }

  async recordView(subjectId: string, kind: 'DOSSIER_VIEWED' | 'GRAPH_VIEWED'): Promise<void> {
    await request<void>('/ledger/views', {
      method: 'POST',
      body: JSON.stringify({ subject_id: subjectId, event_type: kind }),
    });
  }
}
