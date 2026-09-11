# The Scoring Model

The problem statement asks for "an overall Compliance Score and Risk Level." A percentage produced by counting satisfied checks is worse than useless, because it treats a claim proven by a signed government API and a claim read by OCR off a photograph as the same evidence. This model scores what was established **and** how well it was established, and reports compliance and risk as two separate axes rather than one blended number.

## Trust tiers

Every fact carries the tier of the evidence that established it.

| Tier | θ | Meaning | Can assert a hard failure? |
|---|---|---|---|
| `T0` | 1.00 | Cryptographically attested — issuer-signed document via DigiLocker with consent, or a signed API response. The issuer, not the bidder, is the origin. | Yes |
| `T1` | 0.95 | Authoritative API — live response from the issuing authority's own endpoint (GSTN, MCA master data, Udyam). Unsigned but authoritative. | Yes |
| `T2` | 0.85 | Offline-verifiable artefact — a QR decoded to an issuer URL, a PKCS#7 signature validated, a check digit recomputed — but the artefact came from the bidder. | No — raises exception |
| `T3` | 0.70 | Extracted and forensically screened — a value NETRA read from an uploaded document that passed tamper screening. | No — raises exception |
| `T4` | 0.40 | Self-declaration only — the bidder asserted it and nothing corroborates it. | No — informational only |

## Compiling the requirement set

For a tender `T`, NYAYA compiles a requirement set `R(T)`. Each requirement carries:

| Attribute | Domain | Meaning |
|---|---|---|
| `class` | `MANDATORY_STATUTORY`, `MANDATORY_TENDER`, `MANDATORY_IF_CLAIMED`, `SCORING`, `INFORMATIONAL` | Whether failure is a knock-out or a deduction |
| `w_r` | integer 1–10 | Relative weight within the tender |
| `applies_when` | CEL predicate | If false, the requirement is `NOT_APPLICABLE` and leaves the denominator entirely |
| `min_tier` | `T0`–`T4` | Weakest evidence that may satisfy this requirement at all |
| `hard_fail_min_tier` | `T0`–`T1` | Strongest-evidence gate: below this, a negative finding becomes an exception, not a failure |
| `staleness_sla` | duration | How old the supporting fact may be before its contribution decays |

## The compliance score

Let `R_app` be the applicable requirements. For each `r ∈ R_app`, let `s_r = 1` if `SATISFIED`, `0` if `NOT_SATISFIED`; `INDETERMINATE` contributes `0` to the numerator but remains in the denominator.

```
             Σ  w_r · s_r · θ(τ_r) · ρ_r
CS  =  100 × ───────────────────────────
                      Σ  w_r

ρ_r = 1                                    if age(fact_r) ≤ staleness_sla_r
ρ_r = max(0.6, e^(−λ·(age − sla)))         otherwise
```

The recency factor exists because some facts decay and some do not. A company's incorporation date is as true today as it was a decade ago; a GST return-filing status retrieved four months ago is a claim about a world that has moved on. `ρ` decays only past a per-fact-type service level and floors at 0.6 so stale evidence is discounted rather than discarded — discarding would push the requirement to `INDETERMINATE` and unfairly reduce coverage.

## Coverage

```
Coverage = 100 × ( Σ_{r : outcome ≠ INDETERMINATE} w_r ) ÷ ( Σ_{r ∈ R_app} w_r )
```

Coverage is displayed beside every score and **never averaged into it**. A bidder at CS 91 with coverage 98 and a bidder at CS 91 with coverage 62 are in completely different situations, and the officer must see which one they are looking at. Low coverage is a statement about the platform's limitations, not the bidder's.

## Knock-out gates and the asymmetry principle

**The gate rule:** if any requirement with `class ∈ {MANDATORY_STATUTORY, MANDATORY_TENDER}` has outcome `NOT_SATISFIED` **and** was established at tier ≤ `T1`, the recommendation is `NON-RESPONSIVE — refer to officer`, regardless of the compliance score.

**The asymmetry:** if the same requirement is `NOT_SATISFIED` but established at tier `T2` or below, the outcome becomes a **ranked exception** with the evidence attached, and the recommendation becomes `REVIEW REQUIRED`. The system will not assert a failure it cannot prove authoritatively.

An OCR misread on a poorly-scanned certificate should cost a small supplier a follow-up question, not a contract. The bar to help a bidder is low; the bar to harm one is high — and that policy is expressed declaratively in the rule files, not left to whoever writes the scoring code.

## The risk axis

Risk answers a different question from compliance: not "does this bidder meet the criteria?" but "is there reason to doubt what we are being shown?"

| Signal family | Contribution | Examples |
|---|---|---|
| Document integrity | high | Tamper-detector ensemble score, missing/invalid digital signature, metadata contradicting content dates |
| Relationship anomalies | high | DRISHTI cluster membership, shared bank account with a co-bidder, director overlap with a debarred entity |
| Debarment proximity | high | Director or address matches a debarred firm; a near-name match below the linkage threshold |
| Corporate distress | moderate | MCA status other than Active, unsatisfied charges, recent office change + new GSTIN |
| Filing irregularity | moderate | Gaps in GST return filing, EPFO contributions inconsistent with claimed manpower |
| Internal inconsistency | moderate | Same turnover figure differing across CA certificate, ITR and balance sheet |
| Bid-pattern screens | indicative | Coefficient of variation, cover-bidding, rotation patterns across tender history |

A gradient-boosted tree ensemble (LightGBM) over these features produces a calibrated risk probability, with SHAP values stored alongside so the officer sees the top contributing features rather than a bare number. Tree ensembles are chosen deliberately over neural networks: the feature set is small and tabular, labelled data is scarce, trees handle missing features natively, and SHAP is explainable to an auditor in one sentence.

## The Compliance × Risk matrix

Two axes, never blended into one percentage:

```
                    Compliance score →
                 <60      60–79     80–92     >92
Risk  Critical   [   ]   [   ]   [ DANGEROUS ][ESCALATE]
 ↑    High       [   ]   [   ]   [   review  ][ESCALATE]
      Moderate   [seek  ][review][           ]
                  clarify]
      Low        [non-  ][short-][           ][ CLEAR   ]
                  respon.][fall  ]             [PROCEED  ]
```

Cell colour encodes the *recommended action*, not a verdict. Every cell routes to a human; the matrix decides which human and how urgently. The dangerous quadrant is high-compliance / high-risk, because **forged documents are cleaner than real ones**: real bid packages contain smudged scans and certificates issued two days late; a package where every one of fourteen checks passes perfectly is statistically unusual, and unusual is worth a look.

## Worked example

A tender with eight applicable requirements. Bidder claims MSE preference and Class-I local supplier status.

| Requirement | w | Outcome | Tier | θ | ρ | w·s·θ·ρ |
|---|---|---|---|---|---|---|
| GSTIN active (statutory) | 10 | SATISFIED | T1 | 0.95 | 1.00 | 9.50 |
| PAN valid & name match | 9 | SATISFIED | T1 | 0.95 | 1.00 | 8.55 |
| Udyam active, category matches | 8 | SATISFIED | T0 | 1.00 | 1.00 | 8.00 |
| Not debarred (any registry) | 10 | SATISFIED | T1 | 0.95 | 1.00 | 9.50 |
| GST returns filed, 6 months | 6 | SATISFIED | T1 | 0.95 | 0.88 | 5.02 |
| EPFO compliance | 5 | INDETERMINATE | — | — | — | 0.00 |
| Local content ≥ 50% (Class I) | 7 | SATISFIED | T4 | 0.40 | 1.00 | 2.80 |
| Turnover ≥ ₹5 crore | 6 | N/A (entitlement) | — | — | — | excluded |

```
Numerator   = 9.50 + 8.55 + 8.00 + 9.50 + 5.02 + 0 + 2.80 = 43.37
Denominator = 10 + 9 + 8 + 10 + 6 + 5 + 7 = 55   (turnover excluded: N/A)

CS       = 100 × 43.37 / 55 = 78.9
Coverage = 100 × 50/55       = 90.9
Knock-out gates: none breached
Risk: LOW
→ Matrix cell: 60–79 × Low → shortfall letter
```

The score is not driven by anything the bidder did wrong: the local-content claim rests on a self-declaration (tier T4) because the contract value sits below the auditor-certificate threshold, and EPFO could not be reached at all. The correct officer action is a shortfall letter naming exactly those two items — and the turnover requirement was excluded rather than passed, because the entitlement engine recognised the valid Udyam registration and applied GFR relief for micro and small enterprises. Turn that engine off and this compliant micro-enterprise fails outright on a criterion it was never meant to be held to.
