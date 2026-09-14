/**
 * The demo universe is held to the same contract as the backend.
 *
 * The zero-assertion invariant is the product's central promise: no claim
 * reaches the officer without evidence behind it. If the demo data could
 * quietly violate it, the demo would be dishonest in exactly the way the
 * product exists to prevent — so it is a test, not a convention.
 */

import { describe, expect, it } from 'vitest';
import { universe, DEMO_FIELDS, DEMO_FORENSICS } from './universe';
import { validateGstin, validatePan, crossCheckPanGstin, panInsideGstin } from '@/lib/identifiers';
import { TRUST_FACTOR, canAssertFailure } from '@/types/domain';

describe('zero-assertion invariant', () => {
  it('every assertion in every dossier carries at least one fact', () => {
    for (const [bidderId, dossier] of Object.entries(universe().dossiers)) {
      for (const a of dossier.assertions) {
        expect(a.fact_ids.length, `${bidderId} / ${a.claim}`).toBeGreaterThan(0);
        expect(a.evidence_uris.length, `${bidderId} / ${a.claim}`).toBeGreaterThan(0);
        expect(a.evidence_hashes.length, `${bidderId} / ${a.claim}`).toBeGreaterThan(0);
      }
    }
  });

  it('every fact id referenced by an assertion resolves in the dossier fact map', () => {
    for (const [bidderId, dossier] of Object.entries(universe().dossiers)) {
      for (const a of dossier.assertions) {
        for (const factId of a.fact_ids) {
          expect(dossier.facts[factId], `${bidderId} / ${a.claim} / ${factId}`).toBeDefined();
        }
      }
    }
  });

  it('every fact carries a hash and a server-side retrieval time', () => {
    for (const dossier of Object.values(universe().dossiers)) {
      for (const fact of Object.values(dossier.facts)) {
        expect(fact.evidence.evidence_sha256).toHaveLength(64);
        expect(Number.isNaN(Date.parse(fact.evidence.retrieved_at))).toBe(false);
      }
    }
  });

  it('every extracted field carries a bounding box, so every value has a location', () => {
    for (const fields of Object.values(DEMO_FIELDS)) {
      for (const field of fields) {
        expect(field.bbox).toHaveLength(4);
        const [x0, y0, x1, y1] = field.bbox;
        expect(x1).toBeGreaterThan(x0);
        expect(y1).toBeGreaterThan(y0);
        for (const n of field.bbox) {
          expect(n).toBeGreaterThanOrEqual(0);
          expect(n).toBeLessThanOrEqual(1);
        }
      }
    }
  });
});

describe('the asymmetry principle', () => {
  it('no requirement is failed on evidence weaker than T1', () => {
    for (const [bidderId, dossier] of Object.entries(universe().dossiers)) {
      for (const a of dossier.assertions) {
        if (a.outcome === 'NOT_SATISFIED') {
          expect(
            canAssertFailure(a.tier),
            `${bidderId} failed "${a.claim}" on ${a.tier} evidence`,
          ).toBe(true);
        }
      }
    }
  });

  it('a tamper finding raises an exception rather than failing the bidder', () => {
    const kaveri = universe().dossiers['BDR-KAVERI'];
    expect(kaveri).toBeDefined();
    const turnover = kaveri!.assertions.find((a) => a.rule_id === 'TENDER.FIN.PRIOR_TURNOVER');
    expect(turnover?.tier).toBe('T3');
    expect(turnover?.outcome).not.toBe('NOT_SATISFIED');
    expect(kaveri!.exceptions.some((e) => e.severity === 'HIGH')).toBe(true);
  });
});

describe('score and coverage', () => {
  it('coverage and score are reported separately and stay within range', () => {
    for (const b of universe().bidders) {
      expect(b.compliance.score).toBeGreaterThanOrEqual(0);
      expect(b.compliance.score).toBeLessThanOrEqual(100);
      expect(b.compliance.coverage).toBeGreaterThanOrEqual(0);
      expect(b.compliance.coverage).toBeLessThanOrEqual(100);
      expect(b.compliance.interval[0]).toBeLessThanOrEqual(b.compliance.score);
      expect(b.compliance.interval[1]).toBeGreaterThanOrEqual(b.compliance.score);
    }
  });

  it('NOT_APPLICABLE leaves the denominator rather than counting as a pass', () => {
    const anand = universe().dossiers['BDR-ANAND'];
    expect(anand).toBeDefined();
    const applicable = anand!.assertions.filter((a) => a.outcome !== 'NOT_APPLICABLE');
    const expected = applicable.reduce((sum, a) => sum + a.weight, 0);
    expect(anand!.bidder.compliance.denominator).toBe(expected);
  });

  it('an indeterminate requirement lowers coverage without failing the bidder', () => {
    const kaveri = universe().dossiers['BDR-KAVERI'];
    expect(kaveri).toBeDefined();
    const indeterminate = kaveri!.assertions.filter((a) => a.outcome === 'INDETERMINATE');
    expect(indeterminate.length).toBeGreaterThan(0);
    expect(kaveri!.bidder.compliance.coverage).toBeLessThan(100);
    expect(kaveri!.bidder.recommendation).not.toBe('NON_RESPONSIVE');
  });

  it('the trust factor genuinely discounts weaker evidence', () => {
    expect(TRUST_FACTOR.T0).toBeGreaterThan(TRUST_FACTOR.T1);
    expect(TRUST_FACTOR.T1).toBeGreaterThan(TRUST_FACTOR.T2);
    expect(TRUST_FACTOR.T2).toBeGreaterThan(TRUST_FACTOR.T3);
    expect(TRUST_FACTOR.T3).toBeGreaterThan(TRUST_FACTOR.T4);
  });
});

describe('identifiers are structurally valid', () => {
  it('every bidder GSTIN passes its own mod-36 checksum', () => {
    for (const b of universe().bidders) {
      const result = validateGstin(b.gstin);
      expect(result.ok, `${b.legal_name}: ${result.reason ?? ''}`).toBe(true);
    }
  });

  it('the PAN embedded in each GSTIN is itself a valid PAN', () => {
    for (const b of universe().bidders) {
      const embedded = panInsideGstin(b.gstin);
      expect(validatePan(embedded).ok, `${b.legal_name} / ${embedded}`).toBe(true);
      expect(crossCheckPanGstin(embedded, b.gstin).ok).toBe(true);
    }
  });
});

describe('the demo narrative holds together', () => {
  it('the queue is ranked by decision impact, not by score', () => {
    const ranked = [...universe().bidders].sort((a, b) => a.attention_rank - b.attention_rank);
    const top = ranked[0]!;
    const lowestScore = [...universe().bidders].sort(
      (a, b) => a.compliance.score - b.compliance.score,
    )[0]!;
    expect(top.bidder_id).toBe('BDR-HYDROFLOW');
    expect(top.bidder_id).toBe(lowestScore.bidder_id);

    // The point of the ranking: the cluster outranks higher-scoring, lower-risk
    // bidders despite having the best compliance score in the tender.
    const sterling = universe().bidders.find((b) => b.bidder_id === 'BDR-STERLING')!;
    const clean = universe().bidders.find((b) => b.bidder_id === 'BDR-DECCAN')!;
    expect(sterling.compliance.score).toBeGreaterThan(clean.compliance.score);
    expect(sterling.attention_rank).toBeLessThan(clean.attention_rank);
  });

  it('the dangerous quadrant exists: high compliance with critical risk', () => {
    const sterling = universe().bidders.find((b) => b.bidder_id === 'BDR-STERLING')!;
    expect(sterling.compliance.score).toBeGreaterThan(92);
    expect(sterling.risk.level).toBe('CRITICAL');
  });

  it('the exemption rescues a micro enterprise that would otherwise fail', () => {
    const anand = universe().dossiers['BDR-ANAND']!;
    const turnover = anand.assertions.find((a) => a.rule_id === 'TENDER.FIN.PRIOR_TURNOVER')!;
    expect(turnover.outcome).toBe('NOT_APPLICABLE');
    expect(turnover.exemption?.claimed_by_bidder).toBe(false);
    expect(anand.bidder.enterprise_class).toBe('MICRO');
    expect(anand.bidder.recommendation).toBe('PROCEED');
  });

  it('the cross-document check is one digit apart, as the demo script says', () => {
    const kaveri = universe().dossiers['BDR-KAVERI']!;
    const check = kaveri.cross_doc_checks[0];
    expect(check).toBeDefined();
    expect(check!.observations).toHaveLength(2);
    const [cert, itr] = check!.observations;
    expect(cert!.value_display).toBe('₹42,00,00,000');
    expect(itr!.value_display).toBe('₹4,20,00,000');
  });

  it('the forensic detectors sum to the reported fusion probability', () => {
    const report = DEMO_FORENSICS['DOC-KAVERI-TURNOVER']!;
    const total = report.detectors.reduce((s, d) => s + d.contribution, 0);
    expect(Number(total.toFixed(2))).toBe(report.tamper_probability);
    expect(report.signature_present).toBe(false);
  });

  it('a degraded source lowers a tier instead of blocking the run', () => {
    const epfo = universe().run.sources.find((s) => s.source_id === 'epfo')!;
    expect(epfo.status).toBe('DEGRADED');
    expect(epfo.rung).toBeGreaterThan(1);
    expect(epfo.degraded_reason).toBeTruthy();
    expect(universe().run.status).toBe('COMPLETE');
  });

  it('an unreachable source queues a human task and says so in words', () => {
    const esic = universe().run.sources.find((s) => s.source_id === 'esic')!;
    expect(esic.status).toBe('UNREACHABLE');
    expect(esic.queued_human_tasks).toBe(1);
    expect(esic.degraded_reason).toContain('human verification task');
  });

  it('the relationship graph contains coincidental hard negatives, not only real links', () => {
    const graph = universe().graph;
    const clustered = graph.clusters[0]!.bidder_ids;
    expect(clustered).toHaveLength(3);
    // Deccan shares an auditor and a pincode with cluster members and is
    // deliberately NOT clustered — weak signals must not accuse anyone.
    expect(clustered).not.toContain('BDR-DECCAN');
    expect(graph.edges.some((e) => e.weight === 'WEAK')).toBe(true);
    expect(graph.clusters[0]!.summary).not.toMatch(/collusion/i);
  });

  it('the ledger is a valid hash chain', () => {
    const ledger = universe().ledger;
    expect(ledger[0]!.prev_hash).toBe('0'.repeat(64));
    for (let i = 1; i < ledger.length; i++) {
      expect(ledger[i]!.prev_hash).toBe(ledger[i - 1]!.entry_hash);
    }
  });

  it('the ledger payload never carries personal data, only hashes and metadata', () => {
    for (const entry of universe().ledger) {
      const serialised = JSON.stringify(entry.payload).toLowerCase();
      expect(serialised).not.toMatch(/aadhaar/);
      expect(serialised).not.toMatch(/[a-z]{5}[0-9]{4}[a-z]/); // no bare PAN
    }
  });
});

describe('officer-in-command', () => {
  it('no dossier brief uses the language of adjudication', () => {
    for (const dossier of Object.values(universe().dossiers)) {
      for (const line of dossier.brief) {
        expect(line).not.toMatch(/\bdisqualif/i);
      }
    }
  });

  it('every reason code belongs to at least one action', () => {
    for (const rc of universe().reasonCodes) {
      expect(rc.applies_to.length).toBeGreaterThan(0);
    }
  });
});
