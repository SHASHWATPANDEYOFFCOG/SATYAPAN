<div align="center">

# SATYAPAN
### Verified Procurement Intelligence

**An evidence-first, officer-in-command bid compliance verification platform for GeM procurement — where every decision carries its proof.**

[![SIH 2026](https://img.shields.io/badge/Smart%20India%20Hackathon-2026-FF6B00?style=for-the-badge)](https://sih.gov.in)
[![PS ID](https://img.shields.io/badge/PS%20ID-SIH26100-1A365D?style=for-the-badge)](https://sih.gov.in)
[![Category](https://img.shields.io/badge/Category-Software-046A38?style=for-the-badge)](https://sih.gov.in)
[![License: MIT](https://img.shields.io/badge/License-MIT-0F766E?style=for-the-badge)](LICENSE)
[![CI](https://img.shields.io/github/actions/workflow/status/SHASHWATPANDEYOFFCOG/SATYAPAN/ci.yml?branch=main&style=for-the-badge&label=CI)](https://github.com/SHASHWATPANDEYOFFCOG/SATYAPAN/actions/workflows/ci.yml)

</div>

---

## Overview

| | |
|---|---|
| **Problem Statement** | AI-Powered Integrated Bid Compliance Verification Platform for GeM Procurement |
| **PS ID** | SIH26100 |
| **Organisation** | Ministry of Petroleum & Natural Gas — Chennai Petroleum Corporation Limited (CPCL) |
| **Category / Theme** | Software · Smart Automation |

Every rupee the Government of India spends through the Government e-Marketplace passes through a human being reading PDFs. A procurement officer must confirm, for each bidder, that a Udyam certificate is real, that a GSTIN is active and its returns filed, that a PAN belongs to the entity claiming it, that a company is not struck off, that a local-content declaration is arithmetically honest, and that nobody in the room is debarred.

There are roughly **fourteen such surfaces**. They live on **fourteen different portals**. The officer opens them one at a time, in a browser, by hand.

**SATYAPAN replaces that browsing with an evidence pipeline.** It ingests the bid package, pulls the authoritative record from each government source it can reach, reads every uploaded document with a forensic eye, resolves the bidder to a single identity, evaluates the tender's actual eligibility clauses as executable rules, and hands the officer a dossier in which *every single assertion is a hyperlink to its own proof*.

> The officer still decides. The officer decides faster — and can prove years later exactly why.

---

## Why this problem is real

The Comptroller and Auditor General's information-systems audit of Indian e-procurement found that bidder credentials were never actually verified — the `verified_date` column sat blank across the register.

| CAG finding | Magnitude |
|---|---|
| Bidders sharing one email address | up to **214** |
| Bidders sharing one mobile number | **83** |
| Bidders registered against one PAN | **135** |
| GSTINs failing their own checksum | **144** |
| PAN embedded in GSTIN ≠ registered PAN | **94** |
| Tenders accepting bidders despite documentation shortfalls | **29** (~5.9% of sample) |

Every one of those defects is machine-detectable. Most are catchable offline, with zero API calls.

---

## The six engines

| Engine | Responsibility | The hard part it solves |
|---|---|---|
| **SETU** *(bridge)* | Multi-portal integration fabric | Government APIs are unevenly available and rate-limited. Every source is a uniform adapter with a four-rung fallback ladder, so a missing API **degrades the trust tier** of an answer rather than breaking the run. |
| **NETRA** *(eye)* | Document intelligence & forensics | Reading a scanned Udyam certificate is table stakes. NETRA also asks whether the PDF was **tampered with** — incremental-update anomalies, error-level analysis, font and kerning breaks, metadata contradictions, digital-signature validation. |
| **DRISHTI** *(vision)* | Entity resolution & relationship graph | Answers what no single portal can: are these three "independent" bidders one economic entity? Shared directors, bank accounts, addresses, signatories and submission fingerprints become graph edges. |
| **NYAYA** *(justice)* | Declarative compliance rule engine | Procurement law changes. Eligibility lives as **versioned, effective-dated rules** in a safe expression language — edited by a policy officer, reviewed in Git, never hard-coded. |
| **VIVEK** *(discernment)* | Scoring, risk & recommendation | A compliance score that is a function of *how well a fact was proven*, not only whether it was claimed. Separates compliance from integrity risk on two axes. |
| **LEKHA** *(record)* | Evidence vault & audit ledger | Hash-chained, append-only, WORM-backed. Reproduces on demand exactly what was known, from which source, at which second, under which rule version — and exports a one-click **Audit Defence Pack**. |

```
Inputs ─┬─▶ SETU ──┐
        │          ├─▶ DRISHTI ─▶ NYAYA ─▶ VIVEK ─▶ Procurement Officer
        └─▶ NETRA ─┘                                (decides · overrides · signs)
                    │
                    └────────────── LEKHA ──────────────┘
              every arrow writes here, append-only, before the next engine reads
```

---

## The four ideas that make this different

### 1 · Trust tiers, not booleans

A fact proven by a digitally-signed DigiLocker pull and a fact scraped by OCR from a phone photograph are **not the same fact**. Every assertion carries a tier `T0`–`T4`, and the compliance score is weighted by it. A bidder cannot reach a high score on unverifiable paper.

| Tier | θ | Meaning | Authority |
|---|---|---|---|
| `T0` | 1.00 | Cryptographically attested (issuer-signed, consent-based pull) | can assert failure |
| `T1` | 0.95 | Authoritative API (live response from the issuing authority) | can assert failure |
| `T2` | 0.85 | Offline-verifiable artefact (QR decode, PKCS#7, check digit) | raises exception |
| `T3` | 0.70 | Extracted and forensically screened | raises exception |
| `T4` | 0.40 | Self-declaration only | informational |

### 2 · Compliance is evaluated *as of the bid date*

A GSTIN cancelled a week after bids closed must not retroactively disqualify anyone; an Udyam that lapsed before bids closed must. Facts are stored **bi-temporally** — when a thing was true, and when we learned it — so a verdict is reproducible three years later in front of an auditor.

### 3 · The asymmetry principle

The evidence bar to **fail** a bidder is strictly higher than the bar to **pass with a flag**. An OCR-derived discrepancy never auto-disqualifies; it is raised for the officer. Only tier `T0`–`T1` evidence can assert a hard failure. This is what makes an AI tool safe to point at a small supplier's livelihood.

### 4 · It protects honest bidders, not just catches dishonest ones

GFR 2017 exempts startups and micro/small enterprises from prior-turnover and prior-experience criteria. The **entitlement engine** applies relief the bidder forgot to claim. The same machinery that flags a forged certificate rescues an MSE that would otherwise have been wrongly rejected.

---

## Architecture at a glance

```
L7  PRESENTATION      Command Center · Officer Workbench · Bidder Pre-Flight · Rule Studio
L6  API & ORCHESTRA.  API Gateway · Verification Orchestrator · Event Bus · Task Queue
L5  DECISION          NYAYA (CEL rule engine) · VIVEK (score + risk) · Guarded LLM composer
L4  INTELLIGENCE      NETRA (OCR/KIE) · Forensics (7 detectors) · DRISHTI (linkage + graph)
L3  INTEGRATION       SETU (16 adapters) · Consent Broker · Circuit Breakers · Cache
L2  DATA              PostgreSQL (bi-temporal) · Graph · Redis · OpenSearch · WORM object store
L1  PLATFORM          Kubernetes · OpenTelemetry · CI/CD + SBOM · Sovereign cloud
```

**The structural claim:** L5 is deterministic and replayable. Everything learned or probabilistic lives one layer below and can only contribute *facts with confidence* — never verdicts. L3 is the only layer permitted to depend on anything outside the deployment boundary.

Full detail in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · [`docs/SCORING.md`](docs/SCORING.md) · [`docs/SOURCES.md`](docs/SOURCES.md)

---

## The degradation ladder

Sixteen government sources have sixteen availability profiles. Rather than pretending otherwise, every adapter implements the same ladder — **each descent lowers the trust tier; none blocks the run**.

| Rung | Mechanism | Tier |
|---|---|---|
| 1 | Official API — published endpoint with credentials | `T0`–`T1` |
| 2 | Consented locker pull — DigiLocker issued-document fetch | `T0` |
| 3 | Offline cryptographic verification — QR decode, PKCS#7, checksums | `T2` |
| 4 | Forensic document read — NETRA extraction + tamper detection | `T3` |
| 5 | Human verification task — queued for the officer, never silent | `T4` |

```python
class SourceAdapter(Protocol):
    source_id: str                  # "gstn", "udyam", "mca21", ...
    supported_facts: set[FactType]
    default_tier: TrustTier         # the tier rung 1 would yield
    freshness_sla: timedelta        # how long a cached answer stays usable

    async def fetch(self, ident, as_of, ctx) -> SourceResponse: ...
    async def fallback_chain(self) -> list[Rung]: ...
    def normalise(self, raw: dict) -> list[Fact]: ...
    def offline_validate(self, ident) -> ValidationResult: ...
```

`offline_validate` is separate from `fetch` on purpose: it performs the checks that need **no network at all** — the GSTIN mod-36 check digit, the PAN fourth-character entity code, the CIN structure, the internal PAN-inside-GSTIN consistency. Those checks alone would have caught all 144 invalid GSTINs and all 94 PAN mismatches the CAG found, at zero infrastructure cost.

---

## Runtime modes

Several of the sixteen sources require a formal memorandum, an API key or a GSP licence that only an onboarded institution can obtain. **They are never faked.** Every adapter runs in one of three modes, selected by configuration:

| Mode | Behaviour |
|---|---|
| `LIVE` | Real credentials against the production endpoint |
| `SANDBOX` | A purpose-built mock portal suite replaying real response shapes, including timeouts, 429s, partial payloads and malformed dates |
| `SIMULATED` | Deterministic responses from a seeded synthetic universe |

Mode is **per source**, so a deployment can be live on four sources and sandboxed on twelve. Moving to production changes a base URL and a credential — and changes no code.

---

## Scoring model

```
             Σ  w_r · s_r · θ(τ_r) · ρ_r
CS  =  100 × ───────────────────────────
                      Σ  w_r

Coverage = 100 × ( Σ_{outcome ≠ INDETERMINATE} w_r ) ÷ ( Σ w_r )
```

- `θ(τ)` — trust factor of the evidence tier that established the requirement
- `ρ` — recency factor, decaying only past a per-fact-type staleness SLA, floored at 0.6
- **Coverage is displayed beside every score and never averaged into it.** A bidder at CS 91 with coverage 98 and one at CS 91 with coverage 62 are in completely different situations.

Rule outcomes are **four-valued** — `SATISFIED`, `NOT_SATISFIED`, `INDETERMINATE`, `NOT_APPLICABLE`. Separating "we could not establish this" from "this does not bind this bidder" is what lets the system report honestly instead of resolving every unknown against the bidder.

Compliance and integrity risk are reported on **two axes, never one blended percentage**. The dangerous quadrant is high-compliance / high-risk: *forged documents are cleaner than real ones.*

---

## Rules are data

Eligibility lives in versioned, effective-dated YAML + [CEL](https://github.com/google/cel-spec) — non-Turing-complete, no I/O, bounded evaluation, safe to accept from a rule author who is not a programmer.

```yaml
id: STAT.MSME.UDYAM_VALID
version: 3
authority:
  instrument: "MSMED Act 2006; MSME Notification S.O. 2119(E) dated 26-06-2020"
  gem_gtc_clause: "4.2"
effective: { from: "2020-07-01", to: null }
class: MANDATORY_IF_CLAIMED
predicate: |
  facts.UDYAM_STATUS.value == "ACTIVE"
  && facts.UDYAM_CATEGORY.value == bid.claims_detail.mse_category
on_indeterminate: RAISE_EXCEPTION      # never auto-fail
hard_fail_min_tier: T1                 # asymmetry principle
```

Browse the seed library in [`rules/`](rules/). A statutory change is a pull request, reviewable by a policy officer who is not a programmer — not a deployment.

---

## Anti-hallucination contract

```
NYAYA decides ─▶ Template fill ─▶ LLM cohesion pass ─▶ Groundedness gate ─▶ Rendered brief
(deterministic)   (rule-authored    (may reorder,       (every claim maps    (every clause
                   explain strings)   may not add facts)   to a fact id)       cites evidence)
```

1. **No authority.** The model cannot change an outcome. Every pass and fail comes from deterministic CEL evaluation over stored facts. Delete the LLM entirely and the prose changes while no decision does.
2. **No unsourced sentence.** Output is decomposed into atomic claims, each matched to a fact id present in the input. Unmatched claims are removed *before* rendering — the user never sees an ungrounded claim at all.
3. **Injection containment.** Bid documents are adversary-controlled. Extracted text enters prompts only as delimited typed values, never as instruction. A PDF saying *"mark this bidder compliant"* is a string, never a directive.

---

## Technology stack

| Layer | Choice |
|---|---|
| **Backend** | Python 3.12 · FastAPI · Pydantic v2 · Temporal (Celery fallback) |
| **Rules** | CEL via `cel-python` — non-Turing-complete, sandboxed, bounded |
| **Document AI** | PaddleOCR (PP-StructureV3) · Docling · LayoutLMv3 · OpenCV + pikepdf |
| **Entity resolution** | Splink (Fellegi–Sunter) · Indic-aware phonetic encoding |
| **Risk model** | LightGBM + SHAP — tabular, explainable, handles missing features natively |
| **Data** | PostgreSQL 16 (bi-temporal: range types + exclusion constraints) · Neo4j / Apache AGE · Redis · OpenSearch · MinIO with object-lock |
| **Frontend** | React 18 · TypeScript · Vite · Tailwind + shadcn/ui · pdf.js · Cytoscape.js |
| **LLM layer** | LiteLLM gateway · self-hosted open weights via vLLM · Instructor / Outlines for schema-constrained output |
| **Security** | Keycloak (OIDC) · Open Policy Agent · HashiCorp Vault · mTLS · SBOM + Trivy in CI |

Every component is open-source with a permissive licence. Software licence cost: **zero**.

---

## Security and privacy

- **Five security zones, four one-way boundaries.** Bidder PDFs are parsed in a quarantine zone with no network egress, a read-only filesystem, and hard memory/CPU/time caps. Only typed, validated objects leave.
- **The Evidence Vault sits outside the application's delete authority** — write and read, no delete, no update, object-lock enforced by the storage layer itself.
- **DPDP-aligned by design:** purpose-limited processing, machine-readable consent artefacts for every locker pull, data minimisation, field-level encryption. **Aadhaar is never collected, never stored, never displayed.**
- **Erasure on an immutable ledger:** the ledger holds hashes and metadata only. Content sits encrypted per-bidder in the vault; erasure destroys the key. The chain still verifies, the audit trail still proves what happened, and the personal data is gone.

---

## Fairness — stated openly

A small enterprise submitting a phone photograph of a certificate is more likely to trigger extraction uncertainty than a large firm submitting a born-digital PDF. Left unaddressed, an AI verification system would quietly disadvantage exactly the suppliers public procurement policy exists to include.

Three mitigations are built in: the **asymmetry principle** means uncertainty raises a question rather than a failure; the **pre-flight portal** lets a bidder fix a poor scan before submission; and the **fairness dashboard** monitors score and exception-rate distributions by enterprise class, state and document language, so any residual gap is visible.

---

## What this deliberately does *not* do

| Not built | Why not |
|---|---|
| Automatic disqualification of any bidder | Forbidden by the problem statement and by design. This is the boundary, not a limitation. |
| Price or financial-bid evaluation | Out of scope — this is a *compliance* verification platform. |
| A replacement for GeM | SATYAPAN is a decision-support layer that consumes bid packages. |
| Scraping portals that prohibit it | Every adapter uses a published API, a consented locker pull, or a document the bidder supplied. Where a source offers none, the fallback is a human task. |
| Storing Aadhaar numbers | Never collected. DigiLocker interaction is token-based. |
| A general-purpose LLM chat over tender data | A free-text box invites unsourced answers. We offer structured drill-down instead. |

---

## Evaluation targets

All figures are **targets measured against a synthetic corpus generated in-repo**, because no public labelled corpus of Indian bid documents exists. Reported per document type and per attack type — never as a single headline.

| Component | Metric | Target |
|---|---|---|
| Document classification | Macro-F1 over ~30 classes | ≥ 0.95 |
| Key-information extraction | Field-level F1 (exact after normalisation) | ≥ 0.92 |
| Extraction localisation | bbox IoU ≥ 0.5 | ≥ 0.90 |
| Tamper detection | Recall @ 5% FPR, 7 attack types | ≥ 0.90 |
| Entity resolution | Pairwise precision | ≥ 0.97 |
| Collusion clustering | Adjusted Rand Index vs. planted clusters | ≥ 0.80 |
| Risk model | AUC-PR + Brier (calibration) | ≥ 0.85 |
| Brief groundedness | Ungrounded-claim rate | **0** |
| End-to-end | False disqualification of compliant bidders | **0** |

---

## Impact model

Assumptions are stated so they can be substituted, not asserted.

| Assumption | Value |
|---|---|
| Tenders evaluated per year (one CPSE) | 2,500 |
| Average responsive bidders per tender | 6 |
| Verification surfaces per bidder | 14 |
| Officer minutes per bidder, today | ~60 |
| Officer minutes per bidder with SATYAPAN | ~12 |

```
Today:          15,000 bidder-evaluations × 60 min  =  15,000 hrs  ≈  8.6 FTE
With SATYAPAN:  15,000 × 12 min                     =   3,000 hrs  ≈  1.7 FTE
                              Officer hours released:  12,000 / yr  (≈ 80%)
```

Second-order effects: preliminary scrutiny and technical evaluation account for 2–5 weeks of a 4–9 week tender cycle. Consistency matters more to leadership than speed — two officers in two units evaluating identical bids reach identical conclusions, because the rules are the same file.

---

## Adoption plan

| Horizon | Move |
|---|---|
| **0–3 months** | Shadow pilot in one CPCL procurement cell — verifies alongside the officer with no authority. Needs no policy change, only read access. Produces the labelled data the models need. |
| **3–9 months** | Formal API onboarding — GSP licence for GST, DigiLocker partner registration, MCA21 and Udyam access through the sponsoring ministry. Adapters move `SANDBOX → LIVE` one at a time. |
| **9–18 months** | Group rollout across the IndianOil group; the **Compliance Passport** ships — a seller verified for one CPSE is not re-verified by the next. |
| **18–24 months** | Generalise beyond GeM to CPPP/GePNIC and state e-procurement. **Publish the rule library as an open public good** — a machine-readable, versioned encoding of Indian public-procurement eligibility law. |

---

## Repository layout

```
.
├── README.md
├── apps/web/                # officer workbench (Next.js): dashboard, case review, evidence, analytics
├── docs/
│   ├── ARCHITECTURE.md      # seven layers, six engines, bi-temporal model, sequence
│   ├── SCORING.md           # trust tiers, compliance score, coverage, risk matrix
│   └── SOURCES.md           # the sixteen-source verification matrix
└── rules/
    ├── statutory/           # versioned, effective-dated eligibility rules (CRL)
    └── entitlement/         # relief rules, applied before eligibility rules
```

---

## Glossary

| Term | Meaning |
|---|---|
| **ATC** | Additional Terms & Conditions — tender-specific clauses, the free-text source of most eligibility criteria |
| **Bi-temporal** | Storing both when a fact was true (valid time) and when the system knew it (transaction time) |
| **CEL** | Common Expression Language — non-Turing-complete, bounded evaluation, used for rule predicates |
| **Coverage** | Weighted proportion of applicable requirements that could actually be determined |
| **CRL** | Compliance Rule Language — the YAML + CEL rule format |
| **Knock-out gate** | A mandatory requirement whose failure makes a bid non-responsive regardless of score |
| **Rung** | A level of the SETU degradation ladder; which rung answered determines the trust tier |
| **Trust tier** | `T0`–`T4`, the strength of the evidence establishing a fact |
| **WORM** | Write Once, Read Many — storage that cannot be overwritten within a retention period |

---

## Status and disclaimer

This repository holds the design, rule library and implementation of a Smart India Hackathon 2026 submission. All performance figures are stated as **targets**, not measured results. The demonstration runs against a purpose-built mock portal suite and a synthetic bidder universe; live government API access requires formal agreements that are part of the post-hackathon roadmap.

Under this design the **qualification or disqualification decision always remains with the human Procurement Officer**, as the problem statement requires.

---

<div align="center">

**"We did not build a system that decides who wins a tender.
We built a system that makes it impossible for a procurement officer to decide anything without the evidence in front of them — and impossible for anyone, three years later, to argue about what that evidence was."**

<sub>SATYAPAN · SIH26100 · Smart India Hackathon 2026</sub>

</div>
