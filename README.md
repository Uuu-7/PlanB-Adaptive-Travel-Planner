**English** | [简体中文](README_CN.md)

# Plan B — Adaptive Travel Planner

**Plans change. The journey goes on.**

**Plan B: Adaptive Travel Replanning and Decision Support for Independent Travelers**

An interactive travel decision-support tool featuring constraint-aware itinerary replanning, transparent trade-off comparison, spatial visualization, and reversible adjustments.

`React` · `TypeScript` · `Vite` · `Tailwind CSS` · `Lucide React` · `Vitest` · `Playwright`

**Live Demo:** [https://uuu-7.github.io/PlanB-Adaptive-Travel-Planner/](https://uuu-7.github.io/PlanB-Adaptive-Travel-Planner/)

**Release: V2.1 / v2.1.0.** Product features are frozen. The GitHub Pages demo is public and requires no account. You can also [run it locally](#getting-started).

[Overview](#product-overview) · [Problem](#the-problem) · [Demo](#product-demo) · [User journey](#core-user-journey) · [Mechanisms](#product-mechanisms) · [Evolution](#product-evolution) · [Design decisions](#design-decisions) · [AI collaboration](#ai-assisted-development) · [Architecture](#technical-architecture) · [Validation](#validation) · [Structure](#project-structure) · [Run locally](#getting-started) · [Deployment](#deployment) · [Limitations](#known-limitations) · [Attribution](#data-and-assets) · [Author](#author)

<a id="product-overview"></a>
## Product overview

Traditional travel planners help users decide where to go. Plan B helps them decide what to do when their plans change.

The product is designed for independent travelers taking multi-city trips of roughly two weeks to two months, alone or with a small group. These travelers may welcome an unexpected invitation or want more time in a place, while still needing to honor fixed stays, events, and a final departure date.

Plan B focuses on **travel replanning**: change part of an existing itinerary, preserve important decisions, and understand the consequences before committing. It is an independent personal product MVP, with an English interface and no registration, backend, or paid API.

<a id="the-problem"></a>
## The problem

A small decision can have a long tail. Two extra nights in the current city may shorten a later stay, move arrival dates, remove a stop, or conflict with a commitment.

The working product hypothesis is that travelers need more than a regenerated itinerary: they need to understand **what can change, what must stay, and which trade-offs they are willing to accept**. This framing comes from the product brief and subsequent owner reviews, not from claimed interviews or field research.

The built-in fictional scenario makes that problem concrete: a traveler in Isfahan wants two more nights after meeting local friends, while preserving the final Tehran stay and January 18 departure. The sample uses a clearly labeled simulated date of December 29, 2026; its 31-night journey runs from December 18, 2026 to January 18, 2027. These are illustrative arrangements, not verified travel recommendations.

<a id="product-demo"></a>
## Product demo

The screenshots below were captured from the running V2.1 production build. Both READMEs use the same image files. The live demo uses the same frozen features; sample arrangements remain fictional and there is no real-time travel service.

![Plan B landing page](docs/v2.1/screenshots/01-landing.png)

<details>
<summary>My Journey — timeline, constraints, and remaining time</summary>

![My Journey timeline](docs/v2.1/screenshots/03-my-journey.png)

</details>

<details>
<summary>Replan Journey — a request alongside its actual constraints</summary>

![Replan Journey](docs/v2.1/screenshots/04-replan-journey.png)

</details>

<details>
<summary>Compare Plans — alternatives, actual nights, and detailed changes</summary>

![Compare Plans overview](docs/v2.1/screenshots/05-compare-plans.png)

</details>

<details>
<summary>Interactive route map — separate visits, shared city coordinates</summary>

![Interactive journey route map](docs/v2.1/screenshots/03b-my-journey-map.png)

</details>

<details>
<summary>Applied plan — change summary, inspection, and undo</summary>

![Applied plan feedback](docs/v2.1/screenshots/08-applied-change.png)

</details>

<details>
<summary>Mobile comparison — local table scrolling and accessible actions</summary>

![Mobile plan comparison](docs/v2.1/screenshots/09-mobile-compare.png)

</details>

Start with **Explore a Demo** to skip setup, or **Create My Journey** to enter dates, destinations, preferences, and fixed events. The sample invitation opens a prefilled request that remains editable.

<a id="core-user-journey"></a>
## Core user journey

```mermaid
flowchart LR
    A["Create or load a journey"] --> B["Set constraints"]
    B --> C["Request a change"]
    C --> D["Confirm the request"]
    D --> E["Compare alternatives"]
    E --> F["Review changes"]
    F --> G["Apply selected plan"]
    G --> H["Updated journey"]
    H --> I["Undo if needed"]
    I --> B
    E -->|Edit request| C
    E -->|Cancel| J["Keep current journey"]
```

Request / Compare / Apply reflects the actual workflow. Selecting an alternative changes the preview; it does not overwrite the journey. Returning to Request invalidates earlier candidates. Applying a plan rechecks its version and hard constraints. The last applied change can be undone, including after a refresh.

<a id="product-mechanisms"></a>
## Four product mechanisms

| Mechanism | Product behavior |
|---|---|
| **Constraint-aware Planning** | Completed and elapsed nights, locked stay dates, fixed events, and journey boundaries are protected. Preferred destinations, minimum stay length, and pace are soft preferences. A fixed event does not lock the entire stay. |
| **Transparent Trade-offs** | Compare alternatives using the same dimensions, then inspect an individual plan's dates and night changes. Changed stays appear first; unchanged stays can be expanded. Shared conclusions appear only when all candidates satisfy them. |
| **Spatial Awareness** | Local SVG maps connect adjacent visits and link to timeline selection. Repeated city visits keep distinct segment IDs. Removed stops change the visit sequence; duration-only adjustments do not invent a different route. |
| **Human Agency** | Users express priorities, review the interpreted request, compare options, and explicitly apply one. Cancel preserves the itinerary; undo restores the prior snapshot. There is no unsupported “best plan” score. |

<a id="product-evolution"></a>
## Product evolution

| Version | Product focus | What changed |
|---|---|---|
| **V1.0** | Functional interactive MVP | Established the complete request → alternatives → apply → undo loop and hard-constraint validation. |
| **V2.0** | Decision-oriented interaction | Added side-by-side decision dimensions, explanatory constraint controls, dynamic summaries, and clearer applied-change feedback. |
| **V2.1** | Spatial awareness and final polish | Reduced repeated comparison information; added actual stay lengths, route maps, actionable steps, persistent actions, and a clearer remaining-time hierarchy. |

V1 asked **“How can this itinerary change?”** V2 asked **“How can these alternatives be compared?”** V2.1 asks **“How can changes in time and space be understood more directly?”**

The real comparison-page evidence is available for [V1.0](docs/screenshots/05-compare-plans.png), [V2.0](docs/v2/screenshots/05-compare-plans.png), and [V2.1](docs/v2.1/screenshots/05-compare-plans.png). These are actual iterations, not reconstructed earlier designs. No measured improvement in decision time or satisfaction is claimed.

<a id="design-decisions"></a>
## Product judgment and scope

- **Preserve decisions before optimizing a route.** Every candidate passes the same hard-constraint validator. A conflict explains the protected arrangements and offers editable next steps; constraints are never silently released.
- **Expose alternatives rather than rank a person's priorities.** Keep Every Destination, Prioritize Slow Travel, and Balanced Adjustment represent different strategies. Duplicate or infeasible candidates are omitted instead of filling three slots.
- **Separate choosing a direction from checking consequences.** Compare alternatives is the overview; Inspect selected plan retains exact date differences and external-booking reminders.
- **Add geographic context without pretending to navigate.** Five known city coordinates are bundled locally. Unknown cities retain the planning workflow; there are no invented locations or transport estimates.
- **Keep the MVP focused.** Accounts, live travel data, bookings, GPS, complex routing, payments, and a conversational chatbot are outside scope.

The editorial typography, warm palette, restrained illustration, and progressive disclosure are deliberate design choices. Whether they reduce cognitive effort remains an owner-review question, not an experimentally proven result. [Product decisions](docs/public/PRODUCT_DECISIONS.md) and [iteration record](docs/public/ITERATION_LOG.md) distinguish requirements, implementation choices, observed issues, and open assumptions.

<a id="ai-assisted-development"></a>
## AI-assisted development

The project was developed with **OpenAI Codex**. The human product owner defined the positioning, target scenario, constraint principles, scope, and acceptance criteria; reviewed the running pages; and requested the V2 and V2.1 changes.

Codex proposed implementation details and produced frontend code, interaction logic, the rule-based planning engine, validation and tests, project-specific SVG illustrations, documentation, and release preparation. Product direction and review feedback came from the owner; implementation suggestions and code generation were AI-assisted. This is not presented as an entirely hand-coded project.

**AI-assisted development is different from an AI-powered product.** At runtime, Plan B uses a deterministic rule-based planner and limited request parser. It does not call an LLM. No user interviews, research outcomes, business results, or performance gains have been invented. [The public development record](docs/public/DEVELOPMENT_REPORT.md) summarizes the actual collaboration and verification.

<a id="technical-architecture"></a>
## Technical architecture

| Layer | Implementation |
|---|---|
| Interface | React, TypeScript, Vite, Tailwind CSS, Lucide React |
| Journey state | React state plus versioned browser `localStorage`; current journey and one undo snapshot |
| Planning | Pure rule-based functions for request handling, local night redistribution, and candidate deduplication |
| Validation | One shared validator for generated candidates and final application |
| Dates and identity | UTC calendar-day calculations; independent segment IDs for repeat city visits |
| Comparison | Read-only projections for nights, date shifts, removals, affected stays, and preserved commitments |
| Map | Bundled WGS84 city coordinates, local SVG projection, lazy loading, and an error boundary |
| Verification | Vitest for logic; Playwright with installed Google Chrome for browser flows |

The planner adjusts the target stay and eligible later stays before the next locked anchor. It preserves unrelated segments where possible. It is a bounded heuristic, not an exhaustive optimizer. No server, database, external tile service, or API key is required.

<a id="validation"></a>
## Validation

Final-release checks are recorded in [validation.json](docs/public/validation.json) and the [development report](docs/public/DEVELOPMENT_REPORT.md):

| Check | Result |
|---|---|
| Automated tests | **34 passed**, across 4 test files |
| Browser validation | **22 groups passed** in Chrome / Playwright |
| TypeScript | Passed |
| Production build | Successful |
| Static repository subpath | Resource loading, map chunk, and refresh verified under `/PlanB-Adaptive-Travel-Planner/` |

Coverage includes completed, current, future, and ended journeys; elapsed nights; fixed events; locks; repeated cities; cancellation; stale candidates; application; refresh and undo; comparison metrics; date-only shifts; route order; missing coordinates; and map-load failure fallback.

Normal browser paths reported no captured console or page errors. A separate fault-injection context intentionally blocks the map chunk and verifies that the core workflow still works. Engineering checks do **not** establish usability, traveler safety, or commercial impact.

<a id="project-structure"></a>
## Project structure

```text
.
├── .github/workflows/deploy.yml
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   ├── styles.css
│   ├── components/          # Comparison, maps, constraints, steps, feedback
│   ├── pages/               # Profile and replanning views
│   └── core/                # Data, parser, engine, validation, dates, tests
├── public/favicon.svg
├── scripts/                 # Browser, static-preview, and release checks
├── docs/
│   ├── public/              # Curated public product and release records
│   ├── screenshots/         # Selected V1 comparison evidence
│   ├── v2/screenshots/      # Selected V2 comparison evidence
│   └── v2.1/                # Coordinate attribution and selected final images
├── README.md
├── README_CN.md
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
└── .gitignore
```

Full historical source ZIPs, unselected screenshots, complete local development archives, dependencies, build output, and generated test artifacts are excluded from the published repository. Local history is retained rather than deleted.

<a id="getting-started"></a>
## Getting started

The release was validated with **Node.js 24.12.0** and **npm 11.6.2**. Node.js 24 LTS is recommended for reproduction. The interface requires a modern browser; browser tests use locally installed Google Chrome.

```bash
git clone https://github.com/Uuu-7/PlanB-Adaptive-Travel-Planner.git
cd PlanB-Adaptive-Travel-Planner
npm ci
npm run dev
```

Open [http://127.0.0.1:5173/](http://127.0.0.1:5173/). No account or environment secrets are needed.

```bash
npm test
npx tsc -b --pretty false
npm run build
npm run preview
```

The build is written to `dist/`; the standard production preview uses [http://127.0.0.1:4173/](http://127.0.0.1:4173/).

For the exact repository-subpath browser validation, start:

```bash
node scripts/static-preview.mjs
```

Then, in another **PowerShell** terminal:

```powershell
$env:PLAN_B_URL='http://127.0.0.1:4174/PlanB-Adaptive-Travel-Planner/'
npm run test:browser
node scripts/check-deployment.mjs
```

Fresh browser evidence goes to ignored `test-results/browser/`; deployment checks go to ignored `test-results/release/`. Set `PLAN_B_EVIDENCE_DIR` to use another evidence directory. Existing archived screenshots are not overwritten.

<a id="deployment"></a>
## Deployment

**Live on GitHub Pages.** The public demo is available at the URL above. The checked-in [deployment workflow](.github/workflows/deploy.yml) runs on pushes to `main` and on manual dispatch.

The workflow uses Node.js 24 and runs `npm ci`, TypeScript checks, automated tests, and `npm run build` before uploading **only `dist/`**. A separate job deploys with Pages and OIDC permissions. Vite uses relative asset paths (`base: './'`); the map chunk is included. Pages are client-side views of one entry URL, with no server-side routing or individual-page deep links.

| Host | Build | Output |
|---|---|---|
| GitHub Pages | `npm ci` then `npm run build` | Contents of `dist/` |
| Vercel / Netlify | `npm ci` then `npm run build` | `dist` |

[Deployment notes](docs/public/DEPLOYMENT.md) explain the repository subpath, refresh behavior, and workflow permissions. [Production verification](docs/public/PRODUCTION_DEPLOYMENT.md) records the real public-access checks. Both READMEs point to the same live URL. The original `v2.1.0` tag is unchanged; deployment commits only add configuration and documentation.

<a id="known-limitations"></a>
## Known limitations

- Natural-language parsing supports limited, explicit single-city requests. Ambiguous or complex requests need structured confirmation and may require several steps.
- The planner is a local heuristic: it does not exhaustively search all feasible itineraries, reorder cities, or redistribute nights across the next locked anchor.
- Custom journeys initially distribute nights evenly. A fixed event outside the resulting stay requires the input to be adjusted; initial event placement is not automatically solved.
- Only Tehran, Kashan, Isfahan, Yazd, and Shiraz have bundled coordinates. Unknown cities still support the core planning workflow. A failed map load falls back to the timeline; refreshing can retry loading it.
- Connections show visit order, **not verified transport routes**. There is no verification of transport feasibility, bookings, prices, weather, accessibility, or live safety conditions.
- Data and the last undo snapshot stay in the current browser. There is no account, cloud sync, or cross-device recovery; clearing storage can remove the journey.
- The mobile comparison table scrolls within its own area. The product has an English interface, one-step undo, and no separate view deep links.
- This is a personal product MVP. Engineering coverage is meaningful but not exhaustive; real traveler usability and outcomes remain unvalidated.

<a id="data-and-assets"></a>
## Data and asset attribution

| Material | Source and status |
|---|---|
| Sample itinerary | Fictional product scenario; fixed simulated date and invented commitments, not verified recommendations |
| City coordinates | Wikidata structured P625 data under [CC0](https://www.wikidata.org/wiki/Wikidata:Licensing); exact entities and conversions in [geographic sources](docs/v2.1/GEOGRAPHIC_SOURCES.md) |
| Illustrations and route visuals | Project-specific SVG code produced during Codex-assisted development; no third-party photography or remote basemap |
| Icons | [Lucide](https://lucide.dev/license), ISC license |
| Typography | System Georgia / Times New Roman and Arial / Helvetica fallbacks; no font files redistributed |
| Dependencies | Their respective upstream licenses; see package metadata and the lockfile |

No project-wide MIT, Apache, or other open-source license has been assigned. Public repository visibility does not replace an explicit project license; third-party licenses and the coordinate-data license remain applicable.

<a id="author"></a>
## Author

**GitHub:** [Uuu-7](https://github.com/Uuu-7)  
**Project:** Plan B — Adaptive Travel Planner

An independent personal product, built with human product direction and OpenAI Codex-assisted implementation.
