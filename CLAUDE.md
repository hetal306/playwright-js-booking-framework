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
delete, load tests allowed. Since Step 3 it is also the DEFAULT `baseURL` (`src/config.js`):
tests log in as admin and change data, which doesn't belong on the shared public site. The public
site gets only the read-only UI tests (`npm run test:public`) and the k6 smoke test.

## Tech stack (decided, versions checked online 16 Dec 2026)

| Layer | Choice |
| --- | --- |
| Runtime | Node.js 26 LTS (`.nvmrc`), npm, ES modules (`"type": "module"`) |
| Language | Plain JavaScript + JSDoc + `// @ts-check` (type errors shown in the editor) |
| Test runner | @playwright/test 1.66.0 |
| BDD | playwright-bdd 9.2.1 (feature files → generated Playwright tests in `.features-gen/`) |
| Schema validation | ajv 8.20.0 + ajv-formats 3.0.1 |
| Test data | @faker-js/faker 10.6.0 (installed Step 4) |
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
- Step 3 done (16 Dec 2026): `src/config.js` (`baseURL` = `BASE_URL` env or LOCAL `http://localhost:3003`;
  `adminCredentials` from `RBP_ADMIN_USERNAME`/`RBP_ADMIN_PASSWORD`, default demo account).
  Config split into projects `api` (`tests/api`, no browser) and `ui` (`tests/ui`, Desktop Chrome).
  `src/api/auth-client.js`: `AuthClient` (login, validate, logout, `loginForToken`) + `tokenFrom(response)`
  (token from Set-Cookie). `src/fixtures.js`: `test`/`expect` extended with `authClient` (on the
  anonymous `request`), `adminToken` (logs in through its OWN request context, logs out after the
  test), `adminRequest` (new context with `Cookie: token=...` header). Typed via
  `@type {Fixtures<ApiFixtures, {}, BuiltInTestFixtures, BuiltInWorkerFixtures>}`, so typos in
  fixtures are type errors. Scripts: `test` (all, local), `test:api`, `test:public`
  (`BASE_URL`=public, `--project=ui`); `test:local` removed (local is the default now).
  `tests/api/auth.spec.js` (14): login 200 + 16-char token cookie `Path=/` + empty body; 403 + no
  cookie for wrong password / unknown user / upper-case username / `{}` (data-driven loop); non-JSON
  400; GET 405; validate fresh 200 / unknown 403; logout 200 → validate 403 → logout again 404;
  booking list 403 anonymous / 200 admin; `DELETE /api/room/999999` 403 anonymous and with invalid
  token, 404 with admin (past auth, nothing deleted); logged-out token → 403; known issue
  `GET /api/message/1` without token pinned with `test.fail()`.
  Make-it-fail: 401 instead of 403 → 4 fail; first logout skipped → 1 fails (validate 200);
  message test expecting today's 200 → "Expected to fail, but passed"; `adminRequest.gett` →
  TS2551. Real trap hit while writing: see Gotchas (request context keeps cookies).

- Step 4 done (16 Dec 2026): @faker-js/faker 10.6.0. `src/data/rooms.js`: `ROOM_TYPES`,
  `ROOM_FEATURES` (the 6 of the admin form), `ROOM_PRICE` {1, 999}, `NO_SUCH_ROOM_ID` 999999,
  `TEST_ROOM_PREFIX` "QA-", typedefs `RoomData`/`Room`, `uniqueRoomName()`, `buildRoom(overrides)`.
  `src/api/room-client.js`: `RoomClient` (list, get, create, update, delete, `listRooms()`).
  Fixtures added: `roomClient` (anonymous), `adminRoomClient`, `createdRoomIds` (array; teardown
  deletes each id, 202/404 OK, else console.warn), `createRoom(overrides)` (expects 201, pushes id).
  `tests/api/rooms.spec.js` (23): create = request + new id; read by id + in public list; update
  all fields (202) + read back; delete 202 → not in list → 404; 5 types; prices 1 and 999;
  8 invalid inputs → 400 + `fieldErrors` message + not in list (matched by the random description);
  no token → create/update 403, nothing changed; unknown id update/delete 404; known issues
  (`test.fail()`): GET unknown room 500, duplicate room name accepted.
  **`api` project has `workers: 1`** because of the room race condition (Gotchas).
  Make-it-fail: test fails after `createRoom` → room still deleted (3 runs); cleanup loop off →
  14 `QA-` rooms left; `ROOM_PRICE.max` 1000 → boundary test 400; wrong message → array diff;
  `createRoom({ type: "Penthouse" })` → TS2322 (RoomType union).
  Suite: 39 tests (37 api on 1 worker + 2 ui), ~5 s, 3 green runs in a row, no leftovers.

Code layout: `src/` framework code (config, fixtures, API clients in `src/api/`, test data in
`src/data/`), `tests/api/` API tests, `tests/ui/` browser tests.

## NEXT STEP: Step 5 — Bookings CRUD + negative tests

Explore the booking service first (source + curl): fields (`roomid`, `firstname`, `lastname`,
`depositpaid`, `bookingdates.checkin/checkout` as yyyy-MM-dd, email/phone?), validation, overlapping
dates, who may read/change (guest booking without token vs admin). `BookingClient`,
`buildBooking()` with faker (future dates, unique per test room), cleanup fixture like rooms.
Each booking test creates its own room (`createRoom`) so dates never clash with other tests.

## Roadmap

| # | Step |
| --- | --- |
| 0 | Project setup (git, CLAUDE files, package.json) — **done** |
| 1 | Playwright + first UI test, `@ts-check` + typecheck script — **done** |
| 2 | Local Docker copy (`compose.yaml`), `BASE_URL` switches local/public — **done** |
| 3 | API client + auth (request fixture, demo admin login, 401/403) — **done** |
| 4 | Rooms CRUD API tests, faker data builders, cleanup — **done** |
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
- **A Playwright request context keeps cookies** (like a browser). Logging in through the
  `request` fixture puts the token in its cookie jar, and every later "anonymous" call in that
  test sends it. Log in through a separate context (`adminToken` fixture does).
- Auth API facts (from the source + probing, Dec 2026): login has no response body, token only in
  `Set-Cookie: token=<16 chars>; Path=/`; wrong credentials 403 (never 401); validate/logout take
  `{"token": "..."}`. Services read the `token` cookie and ask auth to validate it.
- URLs must not end with `/`: the website answers `/api/booking/` with 308 → `/api/booking`.
- Auth inconsistencies: `GET /api/booking` anonymous 403, but `GET /api/report` anonymous 400
  (missing required cookie); `GET /api/message`, `/api/message/{id}`, `/api/message/count`,
  `/api/booking/summary?roomid=` need no token. `GET /api/message/{id}` exposing message details
  is pinned as a known issue (`test.fail()`).
- **Room race condition** (RoomDB.create, Dec 2026): all requests share ONE JDBC connection;
  create = INSERT, then `SELECT LAST_INSERT_ID()`. Two creates at the same time can both read the
  newer id → one caller gets the other's room (wrong id, name, type, price). Seen as random wrong
  types/prices and cleanup deleting the wrong room (leftover `QA-` rooms). Bursts of 10 parallel
  creates: wrong room in 3 of 5 bursts, none once the JVM was warm; bursts of 5: none. So NOT
  pinned with `test.fail()` (would be flaky); API project runs on 1 worker; measure it in k6.
  Keep in mind for Step 9: UI tests that create rooms through the API run in the `ui` project,
  in parallel with the `api` worker.
- Room API facts: create 201 + room, update 202 + room, delete 202 (no body), unknown id on
  update/delete 404 but on GET **500** (`query()` reads a row that isn't there). Validation runs
  BEFORE the token check (invalid body without token → 400). Error body: `error`, `errorCode`,
  `errorMessage` (Java internals), `fieldErrors` (readable messages, assert on these). Missing
  `features` → `[null]`. `roomPrice` as string "100" is accepted (Jackson coercion).
- Each service resets its in-memory H2 DB on a timer only if env `dbRefresh` (minutes) is set;
  our compose doesn't set it, so local data only resets on `app:down` + `app:up`.

## Useful commands

```bash
node -v                      # expect v26.x
npm ci                       # install exact versions from package-lock.json
npx playwright install chromium
npm test                     # all tests (api + ui) against the local copy
npm run test:api             # API tests only
npm run test:public          # UI tests against the public demo
npm run test:ui              # Playwright UI mode
npm run report               # open last HTML report
npm run typecheck            # tsc over all .js files
npm run app:up               # local RBP in Docker, waits until healthy
npm run app:logs             # follow logs
npm run app:down             # stop + remove (data reset)
gh auth status               # must be hetal306 before pushing
```
