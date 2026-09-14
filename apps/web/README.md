# SATYAPAN — Officer Workbench

The frontend for SATYAPAN: an evidence surface where a procurement officer makes a defensible decision and can prove, three years later, exactly why.

**It runs with no backend.** The entire application — navigation, the live verification pipeline, the flagship screens — works against a seeded, deterministic demo universe. Flipping one environment variable points the same screens at the real API.

---

## Run it

```bash
npm install
npm run dev          # http://localhost:5173 — VITE_DATA_MODE=demo by default
```

```bash
npm run typecheck    # tsc, strict
npm test             # invariant + render tests
npm run build        # production bundle
npm run preview      # serve the built bundle
```

Node 20+ required. `npm ci` is preferred in CI.

---

## What is built

This is the foundation plus the two flagship screens — the slice that proves the system carries the rest.

| Route | What it is |
|---|---|
| `/` | Overview — the officer's entry, with the real source-health state |
| `/tenders` | Operations — the dense tender table |
| `/tenders/:id` | **Compliance Command Center** — the flagship work queue |
| `/tenders/:id/relationships` | **Relationship Explorer** — escalation-gated, logged, Cytoscape |
| *(drawer, app-wide)* | **Evidence Drill-down** — the signature interaction |

Analytics, intelligence, alerts, reports, rule studio, sources, audit, pre-flight and settings are not built yet. The design system, data layer and domain components they need are.

---

## The seven invariants

These constrain every screen. They are enforced in types and tests, not by convention.

1. **Every number is a door.** No figure appears that cannot be clicked through to the exact value on its exact page, with source, tier, hash and retrieval time. `Assertion.fact_ids` is a non-empty tuple; a test walks every dossier and fails the build on an unsourced claim.
2. **Two axes, never one blend.** `ComplianceScore` cannot be constructed without its `coverage`, and `ComplianceScoreDisplay` has no variant that hides it. Risk is a separate dimension; the Compliance × Risk matrix is the decision surface.
3. **Trust is graded.** Every value carries its tier `T0`–`T4` as a labelled badge. `canAssertFailure()` states the asymmetry once, in code.
4. **Four-valued outcomes.** `INDETERMINATE` is never styled as a failure. `NOT_APPLICABLE` carrying an exemption reads as the positive it usually is.
5. **Say what you could not check.** Coverage, indeterminate items and degraded sources get the same visual weight as findings; the source panel sorts what failed to the top.
6. **Officer-in-command.** The interface never says "Disqualified" — a test asserts it. Every decision requires a reason code before it can be recorded.
7. **Degrade, never block.** An unavailable source lowers a trust tier and coverage and states its reason in plain words. It is never an error page.

---

## Architecture

```
src/
├── app/          router (typed search params), providers, render tests
├── routes/       one module per route
├── components/
│   ├── layout/   AppShell, nav, theme + language toggles
│   ├── command/  command palette (⌘K)
│   ├── ui/       button, card, tooltip, the four async states
│   ├── domain/   TierBadge, OutcomeChip, ComplianceScore, matrix, source health…
│   ├── evidence/ the drill-down: drawer, document canvas, bbox overlay, forensics
│   └── graph/    Cytoscape wrapper (lazy)
├── data/         repository interface + mock + live + the seeded universe
├── types/        the domain contract
├── styles/       tokens.css — the only file with a raw colour
└── i18n/         en, hi
```

**The repository seam.** Every data access goes through `SatyapanRepository`. `MockRepository` serves the seeded universe with simulated latency and a deterministic SSE replay; `LiveRepository` calls the real API. `src/data/index.ts` picks one:

```ts
export const repository: SatyapanRepository =
  DATA_MODE === 'live' ? new LiveRepository() : new MockRepository();
```

Switching modes changes no screen, no component and no type.

**Domain types** live in `src/types/domain.ts` and mirror the backend's OpenAPI 3.1 schema. When the backend ships, that file is replaced by generated output and nothing else changes — which is why no component defines a domain shape locally.

---

## The demo universe

Seeded, byte-stable, and built around the tender from the design dossier: **GeM/2026/B/4471299 — centrifugal pumps, CPCL Manali, bids opened 14 Sep 2026**.

| Bidder | Compliance | Risk | Why it is in the demo |
|---|---|---|---|
| Hydroflow Engineering | **41.1** (coverage 72.6%) | LOW | GSTIN cancelled before the bid date — 2 knock-out gates on T1 evidence |
| Sterling Fluid Systems +2 | **94.3** (coverage 100%) | **CRITICAL** | The dangerous quadrant: flawless paperwork, shared director, bank account and submission fingerprint |
| Kaveri Pumps & Systems | **87.5** (86.6–88.4) | HIGH | Turnover certificate tampered; the ITR says ₹4,20,00,000 against the certificate's ₹42,00,00,000 |
| Anand Engineering Works | **94.4** (coverage 100%) | LOW | MSE relief under GFR 2017 rescued a micro enterprise that never claimed it |

Those scores are **derived, not asserted** — `scoreFrom()` computes them from the weights and trust tiers of the authored evidence, so the drill-down can show the arithmetic. Kaveri's band exists because its turnover rests on T3 evidence.

Identifiers carry real structure: every GSTIN passes its own mod-36 checksum and embeds a valid PAN — the two checks the CAG found 144 and 94 bidders failing.

The relationship graph contains genuine links **and** coincidental hard negatives (a shared auditor, a shared pincode) that are deliberately *not* clustered.

---

## Environment

```bash
VITE_DATA_MODE=demo          # demo | live
VITE_API_BASE_URL=/api/v1    # live only
VITE_SSE_URL=/api/v1/verifications/stream
VITE_OIDC_ISSUER=            # Keycloak, live only
VITE_OIDC_CLIENT_ID=satyapan-web
```

Copy `.env.example` to `.env.local`.

---

## Conventions

- **Theming** is a single-file edit: `src/styles/tokens.css`. No component references a raw hex. Light and dark are both complete; the theme is applied before first paint by an inline script so there is no flash.
- **Adding a language**: add a dictionary satisfying `Dictionary` in `src/i18n/`, register it in `DICTIONARIES`. Keys are typed against English, so a missing key is a compile error.
- **Colour never carries meaning alone.** Every tier, outcome, flag and matrix cell also has an icon or text label — these screens get photocopied into procurement files and read by colour-blind officers.
- **Heavy libraries stay lazy.** Cytoscape (444 kB) and pdf.js (365 kB) load only on the views that use them and are pinned to their own build chunks.

### Two deviations from the original stack, stated plainly

- **Framer Motion is not installed.** The motion in this slice — drawer entry, hover lifts, chart-bar growth — is CSS transform/opacity with `prefers-reduced-motion` honoured. That is lighter and sufficient here. Framer Motion earns its place when orchestrated sequences arrive (the analytics range morphs); add it then.
- **i18next is not installed.** `src/i18n` is a small typed layer with interpolation. i18next earns its place when plural rules and locale-aware formatting arrive.

---

## Testing

```bash
npm test
```

- `src/data/universe.test.ts` — the invariants: zero unsourced assertions, no failure below T1, coverage arithmetic, GSTIN checksums, the hash chain, the narrative holding together.
- `src/app/render.test.tsx` — the invariants surviving contact with the DOM: a score never renders without its coverage, all four outcomes carry text labels, gaps are visible, the exemption reads as a positive, and no rendered row uses the word "disqualified".

---

## What to build next

In the order the design calls for:

1. The dataviz primitives (crosshair, multi-metric tooltip, morphing transitions) — analytics and intelligence depend on them.
2. `/alerts` and `/audit` — they reuse the domain components already built.
3. `/reports` and the Audit Defence Pack export, which is the artefact a CPSE attaches to a CVC reply.
4. `/rule-studio`, `/sources`, `/settings`.
5. `/preflight` — a separate audience, calmer and more guided, with regional languages.
