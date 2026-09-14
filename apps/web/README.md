# SATYAPAN — Verified Procurement Intelligence

An evidence surface for GeM bid compliance verification. A procurement officer makes a defensible qualification decision and can prove, three years later, exactly why.

**It runs with no backend.** Every route, chart and interaction works against a seeded, deterministic universe. One environment variable points the same screens at the real API.

---

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
```

```bash
npm run typecheck    # tsc, strict
npm test             # 34 invariant + render tests
npm run build        # static export to out/
```

Node 20+ required. `npm ci` in CI.

---

## The product in one paragraph

Fourteen compliance checks, sixteen government portals, one officer opening browser tabs by hand with no record of what they saw or when. SATYAPAN replaces that browsing with an evidence pipeline — six engines that pull the authoritative record from every source they can reach, read every uploaded page with a forensic eye, resolve each bidder to a single identity, evaluate the tender's own eligibility clauses as versioned rules, and hand back a dossier where every assertion is a link to its own proof. The officer still decides.

---

## Sitemap

| Route | Purpose | Composition |
|---|---|---|
| `/` | Why the product exists | Public landing — scrollytelling, live hero preview |
| `/dashboard` | What is happening now | Bento of unlike tiles |
| `/tenders` | The whole workload | Dense table, URL filters, detail drawer |
| `/tenders/[id]` | One tender in depth | **Work queue** ranked by decision impact |
| `/tenders/[id]/relationships` | Who is not independent | Cytoscape graph, escalation-gated |
| `/alerts` | What needs response | Incident queue with timelines |
| `/analytics` | Why it is happening | Exploration workbench, morphing charts |
| `/intelligence` | What the system understands | Registry — risk families, detectors, models |
| `/ai` | What I can ask | Conversational, streamed, cited |
| `/reports` | What happened | Document layout + Audit Defence Pack |
| `/rule-studio` | How eligibility is governed | YAML/CEL editor, proposal queue |
| `/audit` | Can I prove it | Ledger explorer, chain verify, replay |
| `/sources` | Can I trust the inputs | Degradation ladder made legible |
| `/status` | Is it up | Services and incident history |
| `/preflight` | Fix it before it costs me | Calculator + simulation (bidder-facing) |
| `/settings` · `/help` · `404` | Config, docs, recovery | Deliberately restrained |

Every page has its own composition. None repeats the hero-plus-bento stamp.

---

## The seven invariants

Enforced in types and tests, not by convention.

1. **Every number is a door.** No figure appears that cannot be clicked through to the exact value on its exact page, with source, tier, hash and retrieval time. `Assertion.fact_ids` is a non-empty tuple; a test walks every dossier and fails the build on an unsourced claim.
2. **Two axes, never one blend.** `ComplianceScore` cannot be constructed without its `coverage`, and the display component has no variant that hides it. Risk is separate; the Compliance × Risk matrix is the decision surface.
3. **Trust is graded.** Every value carries tier `T0`–`T4` as a labelled badge. `canAssertFailure()` states the asymmetry once, in code.
4. **Four-valued outcomes.** `INDETERMINATE` is never styled as failure. `NOT_APPLICABLE` carrying an exemption reads as the positive it usually is.
5. **Say what you could not check.** Coverage, indeterminate items and degraded sources get the same visual weight as findings.
6. **Officer-in-command.** The interface never says "Disqualified" — a test asserts it. Every decision requires a reason code.
7. **Degrade, never block.** An unavailable source lowers a tier and coverage and states its reason in plain words. Never an error page.

---

## Architecture

```
src/
├── app/                 App Router — layout, providers, (console) group
│   ├── page.tsx         public landing (Server Component)
│   └── (console)/       authenticated shell wraps every console route
├── components/
│   ├── layout/          AppShell, contextual sidebar, route transition
│   ├── command/         ⌘K palette (global provider)
│   ├── landing/         hero preview, scrollytelling, magnetic CTA
│   ├── charts/          primitives.ts (pure maths) + chart components
│   ├── ui/              button, cards, drawer, toast, filter bar, states
│   ├── domain/          TierBadge, OutcomeChip, matrix, source health…
│   ├── evidence/        the drill-down: drawer, bbox overlay, forensics
│   ├── graph/           Cytoscape wrapper (lazy)
│   ├── visuals/         ambient field, cursor glow
│   └── pages/           one client component per route
├── data/                repository seam + mock + live + seeded universe
├── types/domain.ts      the contract (mirrors backend OpenAPI)
├── styles/tokens.css    the only file with a raw colour
└── i18n/                en, hi
```

**The repository seam.** Every data access goes through `SatyapanRepository`. `MockRepository` serves the seeded universe with simulated latency and a deterministic SSE replay; `LiveRepository` calls the real API. `src/data/index.ts` picks one:

```ts
export const repository: SatyapanRepository =
  DATA_MODE === 'live' ? new LiveRepository() : new MockRepository();
```

Switching modes changes no screen, no component and no type.

**Server/client boundary.** The landing page is a Server Component; only its hero preview and scroll narrative ship JavaScript. Console pages are client components because they are interactive by nature — but the shared shell, metadata and route structure stay on the server.

---

## Design system

**Neo Architectural.** Dark is the identity; light is equally complete because dossiers get printed into procurement files. Both are the same token names with different values, in `src/styles/tokens.css` — the only file in the application holding a raw colour. Retheming is a single-file edit.

| | |
|---|---|
| Base | `#07080A` → surface `#0F1115` → elevated `#1B1E27` |
| Accent | **one** committed brand colour, Electric Indigo `#6366F1` |
| Reserved | saffron (semantic highlight), violet/cyan (AI only) |
| Balance | ~70% neutral surfaces / 20% secondary / 10% accent and data |
| Type | Inter + JetBrains Mono — mono for identifiers, hashes, timestamps, system states |
| Spacing | 8px rhythm, no arbitrary values |
| Radius | 8/12/16/20/24 — architectural, not pill-shaped |
| Motion | fast 150 · normal 250 · emphasis 400 · complex 650ms |

**Colour never carries meaning alone.** Every tier, outcome, flag and matrix cell also has an icon or text label — these screens get photocopied into procurement files and read by colour-blind officers.

**Glass is for floating surfaces only** — nav, palette, overlays. Never a content card.

---

## Data visualization

Charts are hand-built SVG (`src/components/charts/`) rather than a charting library, because three behaviours mattered more than convenience:

- **Crosshair reports every series** at the hovered instant, not just the line under the cursor. "What was latency doing when errors spiked" is the real question.
- **Datasets morph.** Switching 7D → 90D interpolates the old path into the new one via rAF, so the eye tracks a continuous change instead of re-reading a chart that blinked.
- **Monotone cubic interpolation** that never overshoots. A spline dipping below zero between two positive readings draws a measurement that never happened — not cosmetic in a compliance tool.

Every chart carries an accessible summary and a real data table behind a disclosure. Keyboard users move the crosshair with arrow keys.

---

## The demo universe

Seeded and byte-stable, built around **GeM/2026/B/4471299 — centrifugal pumps, CPCL Manali, bids opened 14 Sep 2026**.

| Bidder | Compliance | Risk | Why it is in the demo |
|---|---|---|---|
| Hydroflow Engineering | **41.1** (cov 72.6%) | LOW | GSTIN cancelled before the bid date — 2 knock-out gates on T1 evidence |
| Sterling Fluid Systems +2 | **94.3** (cov 100%) | **CRITICAL** | The dangerous quadrant: flawless paperwork, shared director, bank account and submission fingerprint |
| Kaveri Pumps & Systems | **87.5** (86.6–88.4) | HIGH | Turnover certificate tampered; ITR says ₹4,20,00,000 against the certificate's ₹42,00,00,000 |
| Anand Engineering Works | **94.4** (cov 100%) | LOW | MSE relief under GFR 2017 rescued a micro enterprise that never claimed it |

Those scores are **derived, not asserted** — computed from the weights and trust tiers of the authored evidence, so the drill-down shows the arithmetic. Kaveri's band exists because its turnover rests on T3 evidence.

Every GSTIN passes its own mod-36 checksum and embeds a valid PAN — the two checks the CAG found 144 and 94 bidders failing. The relationship graph carries genuine links **and** coincidental hard negatives (a shared auditor, a shared pincode) that are deliberately *not* clustered.

---

## Environment

```bash
NEXT_PUBLIC_DATA_MODE=demo          # demo | live
NEXT_PUBLIC_API_BASE_URL=/api/v1    # live only
NEXT_PUBLIC_SSE_URL=/api/v1/verifications/stream
NEXT_PUBLIC_OIDC_ISSUER=            # Keycloak, live only
NEXT_PUBLIC_OIDC_CLIENT_ID=satyapan-web
NEXT_PUBLIC_BASE_PATH=              # set when deploying under a sub-path
```

Copy `.env.example` to `.env.local`.

---

## Deployment

Ships as a **static export** (`output: 'export'`), so it serves from a sovereign object store, an NIC static host or GitHub Pages with no Node runtime. The officer workbench is an authenticated SPA over a typed API — there is nothing to render on a server the API does not already own.

```bash
npm run build                                  # → out/
NEXT_PUBLIC_BASE_PATH=/SATYAPAN npm run build  # under a sub-path
```

Serve `out/` behind the sovereign-cloud ingress; point `NEXT_PUBLIC_API_BASE_URL` at the same origin.

---

## Accessibility

Target **WCAG 2.2 AA + GIGW**. Semantic landmarks and skip link from the first commit. Keyboard-complete triage-to-decision path — a throughput feature before an accessibility one. Never colour alone. Touch targets ≥44px. `prefers-reduced-motion` drops the ambient field, cursor glow, magnetic drift, streaming and chart animation while keeping orienting transitions. Print stylesheet drops colour dependence entirely.

---

## Deliberate omissions, stated plainly

- **No 3D.** Nothing in this domain is spatial. The relationship graph is topological and Cytoscape serves it better than a WebGL scene would.
- **No map.** SATYAPAN has no verified boundary data. `/analytics#geography` is a ranked schematic, labelled as such — an approximate map of India in a government tool invites conclusions the data cannot support.
- **No i18next / Framer Motion.** Motion is CSS transform/opacity with reduced-motion honoured; i18n is a small typed layer. Both libraries earn their place when orchestrated sequences and plural rules arrive — not before.

---

## Testing

```bash
npm test
```

- `src/data/universe.test.ts` — zero unsourced assertions, no failure below T1, coverage arithmetic, GSTIN checksums, the hash chain, the narrative holding together.
- `src/app/render.test.tsx` — the invariants surviving contact with the DOM: a score never renders without its coverage, all four outcomes carry text labels, gaps are visible, the exemption reads as a positive, no rendered row says "disqualified".
