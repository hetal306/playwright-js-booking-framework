# CLAUDE.md — Playwright JS Booking Framework

Context for Claude Code. Read this first in every session. Keep it updated in every step.

## What this project is

A test automation framework in **Playwright + plain JavaScript** for the
**Restful Booker Platform** (RBP), a hotel (B&B) booking practice app with a public website,
an admin area and a REST API.

Focus areas:
1. **BDD**: Gherkin `.feature` files run by Playwright (playwright-bdd), readable by a product owner.
2. **API testing in depth**: CRUD on rooms and bookings, auth, JSON schema validation (ajv),
   negative tests, generated test data (faker).
3. **API + UI end-to-end flows**: create data through the API, check it in the UI (and back).
4. **Load testing with k6** on the API: smoke test, load test with thresholds.
5. **GitHub Actions**: tests on every push, k6 smoke test, HTML report as an artifact.

## Application under test (checked 16 Dec 2026)

- Public site: https://automationintesting.online (website, `/admin`, API under `/api/...`,
  e.g. `/api/room`, `/api/branding`). Shared with everyone: other people change the data at any time.
- Source: https://github.com/mwinteringham/restful-booker-platform (branch `trunk`, GPL-3.0,
  active: last change Nov 2026). Services: booking 3000, room 3001, branding 3002,
  assets/website 3003, auth 3004, report 3005, message 3006.
- Prebuilt Docker images on Docker Hub: `mwinteringham/restfulbookerplatform_{auth,booking,room,
  branding,assets,report,message}` (updated Nov 2026). The repo's own `docker-compose.yml` builds
  from source (needs JDK + Maven); we use the images instead.
- Demo admin account, published in the RBP README: `admin` / `password`. The only login used.

**Decision: local Docker copy is the main target** (Mac and CI): stable data, free to create and
delete, load tests allowed. The public site gets only a small smoke run and the k6 smoke test.

## Tech stack (decided, versions checked online 16 Dec 2026)

| Layer | Choice |
| --- | --- |
| Runtime | Node.js 26 LTS (`.nvmrc`), npm, ES modules (`"type": "module"`) |
| Language | Plain JavaScript + JSDoc + `// @ts-check` (type errors shown in the editor) |
| Test runner | @playwright/test 1.66.0 |
| BDD | playwright-bdd 9.2.1 (feature files → generated Playwright tests in `.features-gen/`) |
| Schema validation | ajv 8.20.0 + ajv-formats 3.0.1 |
| Test data | @faker-js/faker 10.6.0 |
| Load tests | k6 v2.4.0 (Homebrew locally, official action/image in CI) |
| App under test locally | Docker Compose with the RBP images |
| CI | GitHub Actions |
| IDE | IntelliJ IDEA |

Why playwright-bdd and not Cucumber.js: scenarios run as normal Playwright tests, so fixtures,
parallel runs, traces and the HTML report work without extra glue.

## Current state

Step 0 done (16 Dec 2026): git repo (branch `main`, identity set for this repo only),
`.gitignore`, `.nvmrc`, `package.json` (ES modules, no dependencies yet), MIT `LICENSE`,
`CLAUDE.md`, git-ignored `CLAUDE.local.md`, first `README.md`. Not on GitHub yet.

## NEXT STEP: Step 1 — Playwright + first UI test

Install @playwright/test and Chromium, `playwright.config.js`, a first test "home page lists rooms"
against the public site, `jsconfig.json` with `checkJs`, `npm run typecheck`, UI mode.

## Roadmap

| # | Step |
| --- | --- |
| 0 | Project setup (git, CLAUDE files, package.json) — **done** |
| 1 | Playwright + first UI test, `@ts-check` + typecheck script |
| 2 | Local Docker copy (`compose.yaml`), `BASE_URL` switches local/public |
| 3 | API client + auth (request fixture, demo admin login, 401/403) |
| 4 | Rooms CRUD API tests, faker data builders, cleanup |
| 5 | Bookings CRUD + negative tests |
| 6 | JSON schema validation with ajv, custom `toMatchSchema` matcher |
| 7 | BDD setup with playwright-bdd, first feature "Guest books a room", page objects |
| 8 | More features: admin rooms, contact form, Scenario Outline, tags |
| 9 | API + UI end-to-end flows |
| 10 | GitHub Actions: Docker app, typecheck, tests, HTML report artifact |
| 11 | k6 smoke test (public + local), CI; JMeter comparison |
| 12 | k6 load test with stages and thresholds (local Docker only) |
| 13 | README polish, screenshots, final green CI |

## Rules

- **No private data in the repo**: no real emails, names, passwords, tokens. Only the published
  demo account (`admin`/`password`) and made-up test data (faker).
- **Public site = small and short load only**: k6 against automationintesting.online is a smoke
  test (1 virtual user, about 30 s). Anything heavier runs only against the local Docker copy.
- Tests clean up the data they create (shared public site, and repeatable local runs).
- Code comments are about this project only: why a wait, a business rule of RBP, a trap of the
  site. No tutorial comments, no comments that repeat the code.
- Every JS file starts with `// @ts-check`; types via JSDoc.
- Use the latest stable versions, checked online (npm, GitHub releases), not from memory.
- **Keep README.md current in the same step**; describe only what already works.
- Git identity is set per repo (no `--global`): the GitHub noreply address of `hetal306`.

## Gotchas

- **Shared Mac, two GitHub accounts**: run `gh auth status` before any push; it must show
  `hetal306` as the active account (`gh auth switch` if not).
- The public site's data changes under you (other users): never assert exact room/booking counts there.

## Useful commands

```bash
node -v                      # expect v26.x
gh auth status               # must be hetal306 before pushing
```
