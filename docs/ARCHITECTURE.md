# Architecture

SATYAPAN is organised so that the two questions a reviewer always asks — *"where does the AI actually sit?"* and *"what happens when a government portal is down?"* — are answerable by pointing at a single layer. Everything above the Integration layer is deterministic or explainable; everything that can fail externally is confined to one layer with a defined degradation contract.

## Seven layers

```
L7  PRESENTATION        Command Center · Officer Workbench · Bidder Pre-Flight · Rule Studio & Admin
L6  API & ORCHESTRATION API Gateway · Verification Orchestrator (durable, retries, idempotent) · Event Bus · Task Queue
L5  DECISION             NYAYA (CEL rule engine) · VIVEK (score + risk + brief) · Guarded LLM composer
L4  INTELLIGENCE         NETRA (OCR/KIE/classify) · Forensics (7 detectors) · DRISHTI (linkage + graph) · Model Registry
L3  INTEGRATION          SETU (16 source adapters) · Consent Broker · Circuit Breakers · Response Cache
L2  DATA                 PostgreSQL (bi-temporal) · Graph store · Redis · OpenSearch · Object store (WORM)
L1  PLATFORM             Kubernetes · Container registry · OpenTelemetry · CI/CD + SBOM · Sovereign cloud
```

Cross-cutting throughout: **LEKHA** (evidence vault + hash-chained ledger) and **Security, consent & policy** (OPA / Vault / Keycloak).

**The structural claim:** L5 is deterministic and replayable. L4 is probabilistic and must always emit a confidence. L3 is the only layer permitted to depend on anything outside the deployment boundary. Failures are contained by construction, not by handling.

## The six engines

| Engine | Input → Output | Design note |
|---|---|---|
| **SETU** | Identifier + source id → `SourceResponse` (payload, tier, retrieved_at, hash) | The adapter, not the caller, owns the fallback strategy. Adding a 17th source is a new file, not a change to the orchestrator. |
| **NETRA** | PDF/image → `ExtractedField[]` + `ForensicReport` | Extraction and forensics run as **siblings**, not in sequence — a document that fails authenticity checks still yields readable fields for the officer to inspect. |
| **DRISHTI** | Fields + source records → `EntityCluster`, `RelationshipEdge[]` | Record linkage produces a probability, never a silent merge. A wrong link is visible and reversible. |
| **NYAYA** | Requirement set + facts at time t → `RuleOutcome[]` | Deterministic and side-effect-free. Same facts + same rule version → same outcome forever, which is what makes replay possible. |
| **VIVEK** | Outcomes + risk signals → score, tier, brief, exceptions | Produces two numbers on two axes rather than one blended percentage. |
| **LEKHA** | Everything → append-only ledger + WORM object store | Writes happen *before* the next engine reads, not after the run completes. A crash mid-evaluation leaves a partial but valid record. |

## The bi-temporal fact model

A fact is never updated. It is superseded, and both versions remain queryable along two independent time axes:

- **Valid time** — when the fact was true in the world
- **Transaction time** — when SATYAPAN believed it

```sql
SELECT value FROM fact
WHERE type = 'GSTIN_STATUS'
  AND valid_from <= '2026-09-14'
  AND valid_to   >  '2026-09-14'
  AND tx_to IS NULL;
```

A single mutable `status` column would answer with whatever is true *today* — disqualifying a compliant bidder for something that happened after bidding closed. Valid time answers "was the bidder compliant when they bid?" Transaction time answers the auditor's separate question: "what did the system believe on the day the officer decided?" Both are needed, and a system that stores only current state cannot answer either one retrospectively.

## End-to-end sequence

```
1.  Orchestrator compiles the requirement set for the tender, freezes and hashes it
2.  LEKHA: RequirementSetFrozen entry written — before any bid is read
3.  SETU fans out: 16 sources × identifiers, as_of = bid submission time
4.  LEKHA: raw payload + hash stored per response, tier recorded
5.  NETRA reads bid documents (parallel with step 3)
6.  LEKHA: fields with bbox + forensic report stored
7.  DRISHTI resolves identity across source records + documents
8.  Canonical facts emitted
9.  NYAYA evaluates: bi-temporal fact query at as_of, per rule
10. RuleOutcome[] + trace
11. Graph + forensic signals feed the risk axis only
12. VIVEK computes score, coverage, risk, SHAP, brief → LEKHA
13. Dossier assembled: exceptions ranked, every claim a link
14. Officer decision + reason code + signature → LEKHA
```

The ordering constraint that matters: the requirement set is frozen (steps 1–2) **before any bid content is read** — this is what prevents eligibility criteria from being reshaped around the bids actually received.

## Deployment topology

Designed for sovereign / on-premise deployment, not a public SaaS.

- **DMZ / ingress** — WAF, TLS termination, Keycloak (OIDC), MFA for officers
- **Egress zone** — the *only* outbound path; SETU workers behind a static NAT address (government portals commonly allow-list by IP, not by key), mTLS, per-source credentials from Vault
- **Application node pool** — API, orchestrator, NYAYA, VIVEK — horizontally scaled
- **GPU / inference pool** — NETRA models, embeddings, self-hosted LLM via vLLM
- **Stateful set** — Postgres (HA), graph store, Redis, OpenSearch, object store
- **Evidence Vault** — object-lock (WORM), separate credentials, separate retention policy — deliberately outside the application's delete authority

For local development the same topology collapses to a single `docker compose up` with identical service boundaries, so the demo architecture and the deployment architecture are the same drawing at two scales.

## Security zones

Five zones, four one-way boundaries:

| Zone | Contains | Rule |
|---|---|---|
| 0 · Untrusted | Bidder-uploaded documents, public internet | Assume every byte is adversary-chosen. No credentials, no internal network path, ever. |
| 1 · Quarantine | Sandboxed parsing workers | No network egress, read-only root filesystem, memory/CPU/time caps, archive-bomb limits. Only typed, validated objects leave. |
| 2 · Application | Orchestrator, NYAYA, VIVEK, DRISHTI, model inference | mTLS between services, OPA authorisation per call, short-lived Vault credentials. Never directly reachable by a user. |
| 3 · Vault | Evidence objects, ledger, encryption keys | Write and read only — no delete, no update. Object-lock enforced by the storage layer itself. |
| 4 · Egress | SETU workers only | Static NAT address, destination allow-list, per-source credentials, consent artefact checked before any personal-data pull. |

The zone most designs omit is Zone 1. Treating a bidder's PDF as hostile input rather than as data is the difference between a system that can be trusted with a procurement decision and one that cannot.
