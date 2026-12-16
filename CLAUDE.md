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
| Type checking | typescript 7.0.2 (`tsc -p jsconfig.json`, checks JS only, emits nothing) + @types/node 26 |
| Load tests | k6 v2.4.0 (Homebrew locally, official action/image in CI) |
| App under test locally | Docker Compose with the RBP images |
| CI | GitHub Actions |
| IDE | IntelliJ IDEA |

Why playwright-bdd and not Cucumber.js: scenarios run as normal Playwright tests, so fixtures,
parallel runs, traces and the HTML report work without extra glue.

## Current state

Repo: https://github.com/hetal306/playwright-js-booking-framework (public, branch `main`, pushed
16 Dec 2026). No CI yet (Step 10).

- Step 0 done (16 Dec 2026): git repo (branch `main`, identity set for this repo only),
  `.gitignore`, `.nvmrc`, `package.json` (ES modules), MIT `LICENSE`, `CLAUDE.md`,
  git-ignored `CLAUDE.local.md`, first `README.md`.
- Step 1 done (16 Dec 2026): devDependencies @playwright/test, typescript, @types/node; Chromium
  installed. `playwright.config.js`: `testDir ./tests`, `baseURL` = `BASE_URL` env or the public
  site, reporters list + html (never auto-open), trace `retain-on-failure`, screenshot on failure,
  CI: 1 retry + `forbidOnly`; one project `chromium`. `jsconfig.json`: `checkJs`, `strict`,
  `nodenext`, `noEmit`. npm scripts: `test`, `test:ui`, `report`, `typecheck`.
  `tests/ui/home.spec.js` (2 tests): title + h1; every `.room-card` has a type heading,
  `£N per night` and a `Book now` link to `/reservation/<id>?...`; no exact room count.
  Make-it-fail: other h1 text → 1 fails; `€` instead of `£` → 1 fails; `page.goto(123)` →
  typecheck error TS2345.
- Step 2 done (16 Dec 2026): `compose.yaml` (project name `restful-booker`), 7 services from the
  `:latest` images (same version as the public site), `platform: linux/amd64`. Service names
  `rbp-*` are required: the images reach each other by these host names (website image has
  `BOOKING_API=http://rbp-booking:3000` etc., Java images `authDomain=rbp-auth` etc.). Only
  `rbp-assets` (website, Next.js) is published, on 3003; it forwards `/api/*` to the services,
  same URLs as the public site. Health checks: Java services `wget` on
  `http://localhost:<port>/<service>/actuator/health` (context path = service name), website via
  `node` fetch of `/`; `start_period` 240 s. npm scripts `app:up` (`up -d --wait`, timeout 300 s),
  `app:down`, `app:logs`, `test:local` (`BASE_URL=http://localhost:3003`).
  Checked: demo login `POST /api/auth/login` → 200 + `token` cookie; local rooms 101, 102, 103;
  both UI tests pass locally. Make-it-fail: `rbp-room` stopped → rooms test fails ("element(s)
  not found"), name test still passes; app stopped → `ERR_CONNECTION_REFUSED`.

Code layout: `tests/ui/` browser tests (more folders come with the API and BDD steps).

## NEXT STEP: Step 3 — API client + auth

Playwright `request` fixture against `/api/*`, demo admin login (`POST /api/auth/login`,
`token` cookie), a reusable logged-in API context, 401/403 checks; show the curl equivalent.
Run against the local copy (`npm run app:up` first).

## Roadmap

| # | Step |
| --- | --- |
| 0 | Project setup (git, CLAUDE files, package.json) — **done** |
| 1 | Playwright + first UI test, `@ts-check` + typecheck script — **done** |
| 2 | Local Docker copy (`compose.yaml`), `BASE_URL` switches local/public — **done** |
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
- Home page room cards (`#rooms .room-card`) show the room **type** ("Single") as heading, not
  the `roomName` from the API ("101"). Every card image has alt text "Single Room" (site bug).
- Prices on the website are in £ (`£100 per night`); the API returns a plain number (`roomPrice`).
- RBP images are amd64 only: on Apple Silicon the Java services take ~90 s to start (whole app
  ~1 min 45 s). Until then the website answers `/api/*` with 502. Always start with
  `npm run app:up` (waits for health), never test right after a plain `docker compose up -d`.
- `docker compose down` deletes the containers, so the app's data is reset to the
  3 default rooms on the next start.
- The expense tracker's `expense-db` container (port 5432) may be running too; no port clash
  (RBP publishes only 3003).

## Useful commands

```bash
node -v                      # expect v26.x
npm ci                       # install exact versions from package-lock.json
npx playwright install chromium
npm test                     # all tests, headless
npm run test:ui              # Playwright UI mode
npm run report               # open last HTML report
npm run typecheck            # tsc over all .js files
npm run app:up               # local RBP in Docker, waits until healthy
npm run test:local           # tests against http://localhost:3003
npm run app:logs             # follow logs
npm run app:down             # stop + remove (data reset)
gh auth status               # must be hetal306 before pushing
```
