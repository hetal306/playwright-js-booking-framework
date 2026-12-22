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
| BDD | playwright-bdd 9.2.1 (feature files → generated Playwright tests in `.features-gen/`; installed Step 7) |
| Schema validation | ajv 8.20.0 + ajv-formats 3.0.1 (installed Step 6) |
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
16 Dec 2026). CI: `.github/workflows/tests.yml` (Step 10).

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

- Step 5 done (16 Dec 2026): `src/data/bookings.js`: `NO_SUCH_BOOKING_ID`, `NAME_LENGTH`
  (first 3–18, last 3–30), `PHONE_LENGTH` (11–21), typedefs `BookingDates`/`BookingData`/`Booking`,
  `addDays`, `today` (UTC), `futureStay()` (check-in +30..300 days, 1–7 nights),
  `buildBooking(roomid, overrides)` (no email/phone by default), `buildContact()` (example.com
  email + 11-digit phone). `src/api/booking-client.js`: `BookingClient` (create, get, listForRoom,
  summaryForRoom, update, delete; roomId may be a string for the SQL injection test).
  Fixtures added: `bookingClient` (anonymous, enough to create), `adminBookingClient`,
  `createdBookingIds` (teardown deletes, 202/404 OK), `createBooking(roomid, overrides)` (as guest,
  expects 201, returns `booking`), `deleteMessagesFrom(guestName)` (teardown deletes admin messages
  named "First Last"; needed when email+phone are sent).
  `tests/api/bookings.spec.js` (26): guest create 201 `{bookingid, booking}`; admin read by id +
  list for room; update guest+dates (bookingid in body) 200 + read back; delete 202 → 404 → 404;
  email+phone → message in admin inbox (`expect.poll`), booking response has no email/phone;
  6 accepted boundaries (names 3/18/3/30, phone 11/21); 10 rejected inputs → 400 + fieldErrors +
  nothing stored; no token → read/update/delete 403 + unchanged; unknown id 404 ×3; public summary
  = dates only. Known issues: SQL injection in summary, room delete leaves bookings.
  `tests/api/booking-dates.spec.js` (17): existing stay day 0–2; 5 clashes → 409; starts on
  checkout day / a week earlier → 201; same dates other room → 201; checkout = check-in or before →
  409; dd/MM/yyyy or 30 Feb → 400; nothing stored. Known issues: back-to-back before rejected,
  update without bookingid self-conflict, past stay accepted, unknown room accepted, no dates 500.
  Make-it-fail: update without bookingid → 409; booking cleanup off → 28 bookings left; message
  cleanup off → 3 messages left; overlap moved 1 day → 409; `buildBooking("5")` → TS2345.
  Suite: 82 tests (80 api + 2 ui), ~14 s, no leftovers (3 rooms, 3 bookings, 1 message).

- Step 6 done (17 Dec 2026): ajv 8.20.0 + ajv-formats 3.0.1. `schemas/` (draft 2020-12, relative
  `$id` = file name, `$ref` between files): `room`, `room-list`, `booking` (`$defs/bookingDates`,
  `format: date`), `booking-response` (create 201 + update 200), `booking-list`, `booking-summary`,
  `validation-error` (only 400s have a body; 403/404/409 are empty). All `additionalProperties: false`
  (catches leaked/new fields). `src/schemas.js`: `schemas` object (JSON imports
  `with { type: 'json' }`, `resolveJsonModule` in jsconfig), one `Ajv2020` (`allErrors`, `verbose`),
  `schemaProblems(schema, data)` → lines "path problem, got value" (max 10).
  `src/matchers.js`: async `toMatchSchema(response, schema)` on the APIResponse (reads the body;
  message = status + URL + schema title + problems). `src/fixtures.js` exports
  `expect = baseExpect.extend(schemaMatchers)`. Used in rooms.spec (create, read, list, update,
  400s) and bookings.spec (create, read, list, update, 400s, summary); booking-dates.spec only
  checks statuses (empty bodies). New known issue: room without `features` → `[null]` (finding 13).
  Make-it-fail: marker removed → "/features/0 must be string, got null"; `roomPrice` declared
  string → 3 room tests fail; `depositpaid` removed from booking schema → 3 fail ("unexpected
  property"); `schemas.romo` → TS2339; `expect(await r.json()).toMatchSchema` → TS2339.
  Suite: 83 tests (81 api + 2 ui), ~15 s, no leftovers.

- Step 7 done (17 Dec 2026): playwright-bdd 9.2.1. `playwright.config.js`: `defineBddConfig`
  (features `features/*.feature`, steps `features/steps/*.js`, output `.features-gen/`), project
  `bdd` (Desktop Chrome, `workers: 1`: every scenario creates a room, see room race). Scripts:
  `test` and `test:ui` run `bddgen` first, new `test:bdd`. `src/fixtures.js` now exports
  `apiFixtures` and has `deleteBookingsOfRoom(roomid)` (teardown deletes all bookings of the room:
  bookings made in the browser have no id in the test). `src/data/bookings.js`: `futureStay(nights?)`,
  `buildGuest()` (names + email + phone; the website form requires all four). Page objects
  `src/pages/home-page.js` (date fields by position, `chooseDates`, `bookNowLink(roomid)`) and
  `src/pages/reservation-page.js` (`open(roomid, stay)`, `reserve(guest)`, `reserveWithEmptyForm`,
  `priceSummaryCells`, `errorMessages`, `confirmationHeading`, `confirmedDates`).
  `features/steps/fixtures.js`: `test = bddBase.extend(apiFixtures).extend(bddFixtures)` (homePage,
  reservationPage, `story` = per-scenario object: room, stay, guest), `Given/When/Then` from
  `createBdd(test)`. `features/steps/booking.steps.js`: Playwright-style steps (fixtures first,
  then step args), DataTable for the price summary.
  `features/guest-books-a-room.feature` (4): Background creates a Double room £120 via API;
  books 3 nights (price table, confirmation, booking checked via API + schema); empty form → first
  and last name messages, nothing stored; `@fail` dates already booked (page crash, finding 14);
  `@fail` new room on home page (finding 15).
  Make-it-fail: both `@fail` removed → fail at their Then (alert not found / link not found,
  screenshot shows the crash page); total £410 → array diff; step text typo → bddgen "Missing step
  definitions" + snippet; `reservationPag` in a step → TS2339. Suite: 87 tests (81 api + 4 bdd +
  2 ui), ~15 s, 3 green runs in a row, no leftovers.

- Step 8 done (17 Dec 2026): two features + tags. `features/admin-manages-rooms.feature` (@admin,
  10 scenarios): login+logout (@smoke; logout goes to `/`, then /admin/rooms shows the login form),
  wrong password, Outline "adds a <type> room" (Examples tagged @smoke: Double £120; second Examples:
  Single £1, Suite £999; row checked in the admin list + nightly price on the guest's reservation
  page), Outline validation messages (empty name, price 0, 1000), change price (details page),
  remove room (gone from list and public API). `features/guest-contacts-the-bb.feature` (@guest,
  6): message sent + thanks + admin opens it in the inbox (@smoke); Outline 5 invalid fields →
  message shown, nothing in /api/message. Booking feature tagged @guest, main scenario @smoke.
  New: `src/data/messages.js` (`SUBJECT_LENGTH` 5–100, `DESCRIPTION_LENGTH` 20–2000,
  `buildMessage`), `asRoomType(text)` in rooms.js, fixture `deleteRoomsNamed(name)` (rooms made in
  the UI, found by name), BDD fixture `logInAsAdmin` (adminToken as `token` cookie in the browser
  context), page objects `contact-form.js`, `admin-login-page.js`, `admin-rooms-page.js`,
  `admin-room-page.js`, `admin-messages-page.js`; `reservationPage.nightlyPrice`; steps split into
  `booking.steps.js`, `admin.steps.js`, `contact.steps.js`; story type renamed `ScenarioStory`
  (room, stay, guest, adminRoom, message). Script `test:smoke` (`--grep @smoke`, 4 scenarios).
  Make-it-fail: wrong message in an Examples row → expected/received; a valid phone in the
  "wrong phone" row → fails, created message still cleaned up; tag filter: @smoke 4, @admin 10,
  @guest 10. Suite: 103 tests (81 api + 20 bdd + 2 ui), ~35 s (bdd on 1 worker), 3 green runs.

- Step 9 done (17 Dec 2026): project `e2e` (`tests/e2e`, Desktop Chrome), script `test:e2e`.
  `tests/e2e/booking-journey.spec.js` (3) with `test.step`: guest books on the website → API
  (schema) → admin room details row (price = nights × room price) → admin report calendar
  ("First Last - Room: <name>"); admin edits names+dates in place and deletes → API 200 body /
  404; API booking → public `/api/report/room/{id}` ("Unavailable", dates only) → guest calendar.
  `tests/e2e/messages.spec.js` (1): message via API unread → admin opens it in the inbox →
  `expect.poll` read true. New: `src/api/message-client.js`, fixtures `messageClient`, `adminPage`
  (own browser context with the token cookie, next to `page`); page objects `calendar.js`
  (react-big-calendar: `showMonthOf`, `event(title)`), `admin-report-page.js`, `date-field.js`
  (`fillDateField`, shared by home page and admin booking edit), `AdminRoomPage.booking/
  editBooking/deleteBooking`, `ReservationPage.calendar`.
  **Race measured and handled**: api + bdd(4 workers): 1 wrong answer in 3 full runs; api + bdd +
  e2e (1 worker each): 1 in 5 (booking service too). Fix: `bdd` and `e2e` have
  `dependencies: ['api']` (start after api; `ui` has none, it's read-only and used for the public
  site), browser projects fully parallel; `createRoom`/`createBooking` detect a wrong answer and
  look up their own record (room by unique name, booking by room + names), `noteRace` adds a
  report annotation + console.warn. Narrow scripts use `--no-deps`. Forced recovery path (every
  answer treated as wrong): 24 browser tests pass, 12 notes, no leftovers.
  Branding not tested (see Gotchas). Make-it-fail: admin price for 4 nights → "380" vs "285"; edit
  never confirmed → edited row not found; calendar left on the current month → no "Unavailable";
  message never opened → poll "read" false after 5 s.
  Suite: 107 tests (81 api + 20 bdd + 4 e2e + 2 ui), ~25 s (was 35), 8 green runs in a row.

- Step 10 (22 Dec 2026), workflow written and rehearsed locally, **first run on GitHub still to be
  confirmed**: `.github/workflows/tests.yml` ("Tests"): on `push` (all branches; covers PRs from
  this repo) + `workflow_dispatch`; `contents: read`; concurrency cancels older runs of a branch;
  `ubuntu-latest` (= 26.04), timeout 20 min; checkout v7, setup-node v7 (`.nvmrc`, npm cache),
  `npm ci`, typecheck, `playwright install --with-deps --only-shell chromium`, `app:up`,
  `npm test`; on failure `docker compose logs --no-color --tail 200` (`app:logs` follows and would
  hang); upload-artifact v7 `playwright-report` if not cancelled, 14 days. No `app:down`: the
  runner is thrown away. `playwright.config.js`: `github` reporter added when `CI` is set.
  Rehearsal: clean copy of the git files, `npm ci`, fresh app, `CI=1 TZ=UTC`, 2 workers → 107
  passed in 48 s. Make-it-fail (CI mode, exit 1 each): wrong h1 → fails after retry, `::error`
  annotation, report there; one API test wrong → 24 bdd/e2e tests "did not run" (dependency);
  `test.only` → forbidOnly; `page.goto(123)` → TS2345, no report.

Code layout: `src/` framework code (config, fixtures, matchers, schema loader, API clients in
`src/api/`, test data in `src/data/`, page objects in `src/pages/`), `schemas/` JSON schemas,
`features/` Gherkin + `features/steps/` step definitions and BDD fixtures, `tests/api/` API tests,
`tests/e2e/` API + UI flows, `tests/ui/` browser tests, `.github/workflows/` CI.

## NEXT STEP: finish Step 10, then Step 11 — k6 smoke test

Finish Step 10: after the push, check the run on GitHub (green, 107 tests, artifact opens), then
a failing test on a throwaway branch (red, artifact still there), note the run time here and mark
the step done.

Step 11: k6 v2 (check the version online; Homebrew locally, official action in CI). Smoke test of
the read-only API: 1 virtual user, about 30 s, checks + thresholds, against the local copy and the
public site (`BASE_URL`); no writes on the public site. Run it in CI against the Docker copy.
README: k6 compared with JMeter (thread group = VUs, assertions = checks, thresholds).

## Roadmap

| # | Step |
| --- | --- |
| 0 | Project setup (git, CLAUDE files, package.json) — **done** |
| 1 | Playwright + first UI test, `@ts-check` + typecheck script — **done** |
| 2 | Local Docker copy (`compose.yaml`), `BASE_URL` switches local/public — **done** |
| 3 | API client + auth (request fixture, demo admin login, 401/403) — **done** |
| 4 | Rooms CRUD API tests, faker data builders, cleanup — **done** |
| 5 | Bookings CRUD + negative tests — **done** |
| 6 | JSON schema validation with ajv, custom `toMatchSchema` matcher — **done** |
| 7 | BDD setup with playwright-bdd, first feature "Guest books a room", page objects — **done** |
| 8 | More features: admin rooms, contact form, Scenario Outline, tags — **done** |
| 9 | API + UI end-to-end flows — **done** |
| 10 | GitHub Actions: Docker app, typecheck, tests, HTML report artifact — **written, first run pending** |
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
- **Website facts (Step 7)**: the Next.js site is prerendered/cached (`x-nextjs-cache: HIT`); the
  browser loads data from `/ui-api/*` (e.g. `/ui-api/room`, `/ui-api/booking`), which the site
  forwards to the services. The home page shows only the FIRST THREE rooms (`rooms.slice(0, 3)`;
  finding 15): a test room is never on the home page while rooms 1–3 exist, so booking scenarios
  open `/reservation/{id}?checkin=yyyy-MM-dd&checkout=yyyy-MM-dd` directly. Home date fields
  (react-datepicker, dd/MM/yyyy) have labels not linked to the inputs: find them by position;
  "Book now" links take the typed dates at once. Reservation page: "Reserve Now" opens the form
  (Firstname, Lastname, Email, Phone, all required by the site), second click sends; price summary
  = nights × price + cleaning £25 + service £15; validation errors = API `fieldErrors` in a
  `role=alert` list (order not fixed); success = heading "Booking Confirmed" + "yyyy-MM-dd -
  yyyy-MM-dd". A 409 (dates taken) crashes the page: "This page couldn't load" (finding 14).
  Every website booking posts an admin message (email + phone always sent).
- **Admin + contact facts (Step 8)**: admin login form (labels linked) → `/admin/rooms`, sets a
  non-httpOnly `token` cookie (same token as the API), wrong password → `.alert-danger` "Invalid
  credentials" (ui-api answers 401). Logout → home page `/`. Next.js has an empty `role=alert`
  route announcer on every page: never use `getByRole('alert')` alone; use `.alert-danger`.
  Room list rows `data-testid="roomlisting"` (5 `<p>`: name, type, accessible, price, features in
  checkbox order), delete = `.roomDelete` in the row; create row: `#roomName`, `#type`,
  `#accessible`, `#roomPrice`, feature checkboxes with labels (ids differ between create and
  edit), no description/image (site stores a placeholder description). Room details
  `/admin/room/{id}`: Edit → form → Update; "Room price: N". Validation errors as `.alert-danger`.
  Contact form `#contact`: inputs by `data-testid` (ContactName/Email/Phone/Subject/Description;
  "Message" label unlinked), errors `.alert-danger`, success "Thanks for getting in touch <name>!".
  Message rules: name not blank (1 letter ok), email well-formed, phone 11–21, subject 5–100,
  message 20–2000. Inbox `/admin/message`: rows `#message<n>` (name, subject), click opens a
  `role=dialog` with name, phone, email, subject, text and marks it read (nav badge = unread).
- **Admin bookings, report, branding (Step 9)**: `/admin/room/{id}` lists the room's bookings as
  `.detail` rows (`<p>` first, last, price = nights × room price without fees, deposit, check-in,
  check-out) with `.bookingEdit` (pencil) and `.bookingDelete` (bin); edit mode: inputs
  `name=firstname`/`lastname` + two unnamed date pickers (dd/MM/yyyy), `.confirmBookingEdit` /
  `.exitBookingEdit`; it sends PUT with `bookingid`. `/admin/report` = react-big-calendar
  (`.rbc-toolbar-label` "January 2027", "Next" button, `.rbc-event` titled "First Last - Room:
  <roomName>", from `GET /api/report` with token). The reservation page's calendar uses public
  `GET /api/report/room/{id}` → `{report:[{start,end,title:"Unavailable"}]}`. Branding:
  `GET /api/branding` public; `PUT` (token) 202 but rejects relative `logoUrl` — the default
  `/images/rbp-logo.jpg` — with 400 "Url should be a correct url format" (finding 18). The website
  fetches branding in the browser via `/ui-api/branding`, which caches it 60 s
  (`revalidate: 60, tags: ["branding"]`): API changes appear only after that.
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
  Step 9: also hits parallel BROWSER workers (they all start at once) and the booking service;
  handled by project dependencies + recovery in createRoom/createBooking (see Step 9 entry).
  `--project=bdd`/`e2e` also runs `api` (dependency) unless `--no-deps`.
- **SQL injection** (BookingDB, Dec 2026): `queryBookingsById` and `queryBookingSummariesById` use
  `"SELECT * FROM BOOKINGS WHERE roomid = " + roomid`. Public `/api/booking/summary?roomid=1 OR 1=1`
  returns all bookings' dates; `roomid=abc` → 500. Only ever probe this on the LOCAL copy.
- Booking API facts: create needs NO token, 201 `{bookingid, booking}` (no email/phone stored; with
  both, the booking service posts message "You have a new booking!" named "First Last" to the
  message service). Read/list/update/delete need the token. Update 200 (not 202), delete 202,
  unknown id 404 (handled, unlike rooms). Conflicts AND impossible dates → 409; unreadable dates → 400;
  missing `bookingdates` → 500; missing `depositpaid` → false. Conflict check moves the new check-in
  +1 day: back-to-back AFTER ok, BEFORE rejected. Update's conflict check uses the body's
  `bookingid` (send it). No room-exists check, no past-date check. Same LAST_INSERT_ID race as rooms.
  Deleting a room leaves its bookings (orphans).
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
npm run test:bdd             # generate (bddgen) and run the BDD scenarios
npm run test:smoke           # only scenarios tagged @smoke
npm run test:e2e             # API + UI flows (--no-deps: without the api project)
npm run test:public          # UI tests against the public demo
npm run test:ui              # Playwright UI mode
npm run report               # open last HTML report
npm run typecheck            # tsc over all .js files
npm run app:up               # local RBP in Docker, waits until healthy
npm run app:logs             # follow logs
npm run app:down             # stop + remove (data reset)
gh auth status               # must be hetal306 before pushing
```
