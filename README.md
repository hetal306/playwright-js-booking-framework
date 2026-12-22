# Playwright JS Booking Framework

[![Tests](https://github.com/hetal306/playwright-js-booking-framework/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/hetal306/playwright-js-booking-framework/actions/workflows/tests.yml)

Test automation in **Playwright + JavaScript** for the
[Restful Booker Platform](https://github.com/mwinteringham/restful-booker-platform),
a hotel booking practice app with a website, an admin area and a REST API
([public demo](https://automationintesting.online)).

> **Status: in progress.** 81 API tests (auth, rooms, bookings, response schemas), 20 BDD
> scenarios in 3 features, 4 end-to-end flows across API and UI, and 2 UI tests, running against a
> local Docker copy of the app; 18 bugs found so far (see [Findings](#findings)).
> This README grows with each step and describes only what already works.

## What works today

- **BDD scenarios in Gherkin** (20 in 3 features), run by Playwright through
  [playwright-bdd](https://vitalets.github.io/playwright-bdd/) (see [BDD](#bdd-feature-files)):
  - *Guest books a room*: price summary, booking form, confirmation, booking checked through the
    API; a form sent without details; two known website bugs.
  - *Admin manages rooms*: login and logout, wrong password, adding rooms (Scenario Outline over
    types and the price limits), validation messages, changing a price and removing a room, each
    checked on the guest's side as well.
  - *Guest contacts the B&B*: a message sent on the home page and read by the admin in the
    inbox; five invalid inputs (Scenario Outline).
  - Tags `@guest`, `@admin` and `@smoke` (4 key scenarios, `npm run test:smoke`).
- **End-to-end flows across API and UI** (4, see [End-to-end flows](#end-to-end-flows)): a
  booking made on the website is checked in the API, under the room in the admin pages and in the
  admin report calendar; the admin edits and deletes a booking in the browser and the API follows;
  API bookings show as "Unavailable" in the guest's calendar; opening a message in the admin inbox
  marks it as read in the API.
- **Page objects** for the home page, reservation page, contact form, the calendar and the admin
  pages (login, rooms, room details with its bookings, report, messages).
- **API tests for authentication** (14): login with the demo admin, rejected credentials,
  malformed requests, token validation, logout, and which endpoints need a token.
- **API tests for rooms** (24): create, read, update, delete; every room type and the price
  boundaries (1, 999); 8 invalid inputs rejected with the right validation message and nothing
  saved; no changes without a token; unknown ids.
- **API tests for bookings** (43): a guest books without a token; the admin reads, changes and
  deletes; overlapping stays (5 kinds rejected, back-to-back and other rooms accepted); invalid
  dates; name and phone length boundaries; 10 invalid inputs; a booking with email and phone
  posts a message to the admin inbox (checked across two services); access without a token.
- **JSON schema validation** of every response body the tests read: rooms, room list, bookings,
  booking list, the public summary and validation errors, with a custom matcher
  `await expect(response).toMatchSchema(schemas.room)` (see [Response schemas](#response-schemas)).
- API tests use Playwright's built-in HTTP client, no browser. They run one at a time, before the
  browser tests that create data, because of a race condition in the app (see
  [Running in parallel](#running-in-parallel-and-the-race-condition)).
- **Generated test data** with [faker](https://fakerjs.dev): `buildRoom()` makes a valid room with
  random values; a test overrides only what it is about, e.g. `buildRoom({ roomPrice: 999 })`.
  Test rooms are named `QA-XXXXXX`, so they are easy to spot. `buildBooking(roomId)` makes a guest
  with a stay 30 to 300 days ahead; every booking test books its own room, so dates never clash.
- **UI tests for the home page** (2): B&B name, room cards with type, price and booking link,
  in Chromium.
- **Fixtures**: a test asks for `adminToken` or `adminRequest` and gets a logged-in admin;
  the token is logged out again after the test. `adminPage` is a second browser window, logged in
  as admin, next to the guest's `page`. `createRoom()` and `createBooking()` create test
  data, and everything a test creates is deleted after it, **even when the test fails**
  (rooms, bookings, and the admin messages a booking causes).
- **Known issues as tests**: a bug found while exploring is pinned with `test.fail()`, so the run
  stays green while the bug exists and turns red when it is fixed (see [Findings](#findings)).
- Plain JavaScript with `// @ts-check` + JSDoc: `npm run typecheck` reports type mistakes
  without converting the project to TypeScript.
- HTML report, plus trace and screenshot for failed tests.
- **GitHub Actions**: every push starts the whole app in Docker on the runner and runs the
  typecheck and all tests (see [Continuous integration](#continuous-integration)).
- The whole app in Docker on your machine (`compose.yaml`), started with one command that waits
  until every service is healthy.

## Quick start

```bash
npm ci                              # install the exact versions from package-lock.json
npx playwright install chromium     # download the browser
npm run app:up                      # start the app in Docker (first start: ~2 min on Apple Silicon)
npm test                            # run all tests against the local copy
npm run app:down                    # stop the app
```

| Command | What it does |
| --- | --- |
| `npm test` | Generate the BDD tests, then run all tests (API, BDD, UI) against the local copy |
| `npm run test:api` | Run only the API tests |
| `npm run test:bdd` | Generate and run only the BDD scenarios |
| `npm run test:smoke` | Generate and run only the scenarios tagged `@smoke` |
| `npm run test:e2e` | Run only the end-to-end flows |
| `npm run test:public` | Run only the UI tests against the public demo |
| `npm run test:ui` | Playwright UI mode: pick tests, watch them run, time-travel through each step |
| `npm run report` | Open the last HTML report |
| `npm run typecheck` | Check types in all `.js` files |
| `npm run app:up` | Start the local copy of the app in Docker, wait until it is healthy |
| `npm run app:logs` | Follow the app's logs |
| `npm run app:down` | Stop and remove the local copy (its data is reset on the next start) |

## Where the tests run

By default all tests run against the **local copy** at http://localhost:3003. The tests create,
change and delete data and log in as admin, which belongs on your own copy, not on a demo shared
with everyone.

The public demo (https://automationintesting.online) gets only the read-only UI tests:
`npm run test:public`.

The local copy uses the images the app's author publishes on Docker Hub. They are built for
amd64 only; on Apple Silicon, Docker Desktop emulates them, which makes the start slow.
Any other copy: set `BASE_URL`, e.g. `BASE_URL=http://localhost:8080 npm test`.

## API example: log in and use the token

The tests do this through fixtures; by hand with curl it looks like this:

```bash
# 1. Log in with the demo admin: 200, empty body, token in a cookie
curl -i -X POST http://localhost:3003/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"password"}'
# HTTP/1.1 200 OK
# set-cookie: token=<16 characters>; Path=/

# 2. Without the cookie the booking list is refused ...
curl -i http://localhost:3003/api/booking            # 403

# 3. ... with it, it works
curl -i http://localhost:3003/api/booking -H 'Cookie: token=<token>'   # 200 + JSON

# 4. Log out: the token is invalid afterwards
curl -i -X POST http://localhost:3003/api/auth/logout \
  -H 'Content-Type: application/json' -d '{"token":"<token>"}'        # 200
```

Wrong credentials give **403** (not 401). URLs must not end with `/` (`/api/booking/` answers
with a 308 redirect).

## API example: rooms

```bash
# Create (admin token needed): 201 + the room with its new id
curl -i -X POST http://localhost:3003/api/room -H 'Cookie: token=<token>' \
  -H 'Content-Type: application/json' \
  -d '{"roomName":"QA-DEMO1","type":"Double","accessible":true,"image":"/images/room2.jpg",
       "description":"Made-up room","features":["WiFi","TV"],"roomPrice":120}'

curl -s http://localhost:3003/api/room/<id>                      # read (no token): 200
curl -i -X PUT http://localhost:3003/api/room/<id> -H 'Cookie: token=<token>' \
  -H 'Content-Type: application/json' -d '<same JSON, changed>'    # update: 202
curl -i -X DELETE http://localhost:3003/api/room/<id> -H 'Cookie: token=<token>'   # delete: 202

# Invalid data: 400, readable messages in "fieldErrors"
curl -s -X POST http://localhost:3003/api/room -H 'Cookie: token=<token>' \
  -H 'Content-Type: application/json' -d '{"roomName":"QA-X","type":"Single","roomPrice":0}'
# {..., "fieldErrors": ["must be greater than or equal to 1"]}
```

Rules: `roomName` required, `type` one of Single, Double, Twin, Family, Suite (exact case),
`roomPrice` 1–999.

## API example: bookings

```bash
# A guest books (no token): 201 + {"bookingid": N, "booking": {...}}
curl -i -X POST http://localhost:3003/api/booking -H 'Content-Type: application/json' \
  -d '{"roomid":1,"firstname":"Mia","lastname":"Muster","depositpaid":true,
       "bookingdates":{"checkin":"2030-05-10","checkout":"2030-05-12"}}'

# The same dates again: 409 Conflict
# Reading, changing, deleting needs the admin token:
curl -s http://localhost:3003/api/booking/<id> -H 'Cookie: token=<token>'            # 200
curl -i -X DELETE http://localhost:3003/api/booking/<id> -H 'Cookie: token=<token>'  # 202

# Public, no token: only the dates of a room's bookings
curl -s 'http://localhost:3003/api/booking/summary?roomid=1'
```

Rules: first name 3–18 characters, last name 3–30, dates `yyyy-MM-dd` with checkout after
check-in (otherwise 409), optional email and phone (11–21 characters). A guest may check in on
the day the previous guest checks out.

## Response schemas

The JSON schemas in `schemas/` (draft 2020-12) describe each response shape of the API; ajv
checks the bodies against them. They are strict on purpose: `additionalProperties: false` means a
new or leaked field fails the test, e.g. guest names appearing in the public summary, or email
and phone in a stored booking. Dates use `format: "date"`, so `2030-02-30` fails too.

A failure names the request, the schema and every problem with its path and value:

```
Error: expect(response).toMatchSchema(room.schema.json)

Body of 201 http://localhost:3003/api/room does not match "Room":
  /features/0 must be string, got null
```

The schemas are plain JSON files, not tied to this framework. The ones that don't point to another
file (`room`, `booking`, `validation-error`) can be used as they are in a Postman test with
`pm.response.to.have.jsonSchema(schema)`.

## BDD: feature files

Feature files in `features/` describe behaviour in the words of the business, without selectors
or URLs, so a product owner can read and review them. An excerpt of
`features/guest-books-a-room.feature`:

```gherkin
Background:
  Given the B&B has a Double room for £120 per night

Scenario: Guest books a free room for three nights
  When the guest opens the room for a stay of 3 nights
  Then the price summary shows
    | Item            | Amount |
    | £120 x 3 nights | £360   |
    | Cleaning fee    | £25    |
    | Service fee     | £15    |
    | Total           | £400   |
  When the guest reserves the room with their contact details
  Then the booking is confirmed for the chosen dates
  And the B&B has the booking under the guest's name
```

How it runs: `bddgen` turns each scenario into a normal Playwright test (in `.features-gen/`,
not committed), so BDD tests get the same fixtures, parallel runs, traces and HTML report as all
other tests. Step definitions in `features/steps/` call page objects (`src/pages/`) for the
website and the API clients for setup and checks: the room is created through the API, the
booking is made in the browser, and the API confirms it was stored.

- A step text without a step definition stops `bddgen` before anything runs, and it prints a
  snippet for the missing step.
- The type checker knows every fixture a step can ask for, so a typo in a step is an error.
- A known bug is tagged `@fail` in the feature file (Playwright's `test.fail()`).

**Scenario Outlines** run one scenario per row of an Examples table, e.g. the contact form
validation in `features/guest-contacts-the-bb.feature`:

```gherkin
Scenario Outline: Guest is told what is wrong with the <field>
  When the guest sends a message with the <field> "<value>"
  Then the guest is told "<message>"
  And the B&B receives no message from the guest

  Examples:
    | field   | value               | message                                         |
    | name    |                     | Name may not be blank                           |
    | email   | not-an-email        | must be a well-formed email address             |
    | phone   | 0123456789          | Phone must be between 11 and 21 characters.     |
```

**Tags** select scenarios: `@guest` / `@admin` on a feature, `@smoke` on single scenarios or on
one Examples table of an Outline. Playwright filters by tag, e.g.
`npx playwright test --project=bdd --grep @admin`.

Admin scenarios don't log in through the form each time: the browser gets the admin token from
the API as a cookie (`logInAsAdmin` fixture). The login form itself has its own scenario.

## End-to-end flows

Plain Playwright tests in `tests/e2e/` that follow one piece of data across the API and the
website, in both directions, each step named with `test.step` (the steps show in the report):

| Flow | Created in | Checked in |
| --- | --- | --- |
| A guest books a room on the website | Browser (guest) | API (+ schema), admin room details (price = nights × room price), admin report calendar |
| The admin changes, then deletes a booking | API, then browser (admin) | API after each change: new names and dates, then 404 |
| A booked stay is shown to other guests | API | Public `/api/report/room/{id}` (dates only, "Unavailable"), the guest's calendar |
| The admin reads a message | API | Admin inbox (browser), then the API reports it as read |

The guest and the admin are two separate browser windows in one test: `page` is the guest,
`adminPage` the admin (logged in with the API token as a cookie, like `logInAsAdmin`):

```js
test('a booking a guest makes on the website reaches the API and the admin pages', async ({
  page, adminPage, createRoom, adminBookingClient, ...
}) => {
  const room = await createRoom({ roomPrice: 95 });
  await test.step('guest books the room on the website', async () => { ... });
  await test.step('the booking service stored it as entered', async () => { ... });
  await test.step('admin finds it under the room, priced nights × room price', async () => { ... });
  await test.step('admin finds it in the report calendar', async () => { ... });
});
```

Not covered: the B&B's branding (name, address, logo). It is global data that every page shows,
the website caches it for 60 seconds, and the API rejects its own default logo URL (finding 18),
so a test could not reliably put it back.

### Running in parallel and the race condition

The room and booking services can answer a create request with a record another request created
at the same moment (finding 3). Measured while building the end-to-end flows:

- API tests next to the browser tests: a wrong answer in about one full run in four. The API
  tests create about 100 records in quick succession. So the `bdd` and `e2e` projects depend on
  the `api` project and start only once it is done (Playwright project dependencies).
- Browser tests among themselves: they all start at the same moment once the API tests are done,
  and two of them got a wrong room in one of five runs. The test data fixtures handle it: our
  record was stored correctly, only the answer was wrong, so `createRoom()` finds its room by its
  unique name, `createBooking()` its booking by room and guest name. The test goes on, and the
  HTML report shows a "race condition (finding 3)" note.
- Result: the full suite in about 25 seconds instead of 35, green 8 runs in a row.

With dependencies, `npx playwright test --project=bdd` runs the API tests first; add
`--no-deps` to skip them (the `test:bdd`, `test:smoke` and `test:e2e` scripts do). And when an
API test fails, the BDD and end-to-end tests don't run: the summary lists them as "did not run".

## Continuous integration

`.github/workflows/tests.yml` runs on every push to any branch, and by hand from the Actions tab
("Run workflow"):

1. Install the exact package versions (`npm ci`) and check types.
2. Install Chromium.
3. Start the app from the same `compose.yaml` as on your machine and wait until every service
   is healthy.
4. Run all tests. A failed test gets one retry; if that passes, the report calls it "flaky". A
   forgotten `test.only` fails the run.
5. Keep the HTML report, also when tests failed; on a failure the app's logs are printed too.

To read a report: open the run in the Actions tab, download the artifact `playwright-report`
(kept for 14 days, needs a GitHub login), unzip it and run
`npx playwright show-report <folder>`. Failed tests are also marked on the run's page.

## Findings

Found while exploring the source, the API and the website (Dec 2026), numbered in the order
found; severity is my assessment for a real B&B. Where the "Test" column names a file, the bug is
pinned by a test marked `test.fail()` (`@fail` in a feature file): the run stays green while the
bug exists and turns red once it is fixed, so the marker can be removed.

| # | Severity | Finding | Test |
| --- | --- | --- | --- |
| 1 | **High** | **SQL injection** in the public `GET /api/booking/summary?roomid=`: the id is glued into the SQL text, so `roomid=1 OR 1=1` returns the dates of every booking in every room. The admin booking list has the same flaw. | `bookings.spec.js` |
| 2 | **High** | `GET /api/message/{id}` needs no token: contact-form messages (name, email, phone) are readable by anyone (GDPR) | `auth.spec.js` |
| 3 | **High** | **Race condition**: two rooms (or bookings) created at the same moment can return the *other* record to one caller. The service inserts, then asks for "the last inserted id" on one connection shared by all requests. It showed up as tests getting the wrong room back and cleanup deleting the wrong room. | Not pinned: it happens at random (a `test.fail()` would be flaky). API tests run alone on one worker; test data fixtures detect a wrong answer and note it (see [Running in parallel](#running-in-parallel-and-the-race-condition)); to be measured with k6. |
| 4 | Medium | Deleting a room leaves its bookings behind (orphans in the booking service) | `bookings.spec.js` |
| 5 | Medium | Bookings in the past are accepted | `booking-dates.spec.js` |
| 6 | Medium | Bookings for a room that doesn't exist are accepted | `booking-dates.spec.js` |
| 7 | Medium | Asymmetric overlap check: a stay that *starts* on another's checkout day is accepted, one that *ends* on another's check-in day is rejected | `booking-dates.spec.js` |
| 8 | Medium | Updating a booking without `bookingid` in the body conflicts with its own dates (409): the check uses the id from the body, not the URL | `booking-dates.spec.js` |
| 9 | Low | A booking without `bookingdates` answers 500 instead of 400 | `booking-dates.spec.js` |
| 10 | Low | `GET /api/room/{id}` for an unknown id answers 500 instead of 404 (also right after a delete) | `rooms.spec.js` |
| 11 | Low | Duplicate room names are accepted: two rooms "101" can exist | `rooms.spec.js` |
| 12 | Low | Validation errors expose Java internals in `errorMessage` (class and method names, stack details) | Noted; tests check the readable `fieldErrors` |
| 13 | Low | A room created without `features` comes back with `"features": [null]` | `rooms.spec.js` (found by the room schema) |
| 14 | **High** | **The booking page crashes when the dates are taken**: the API correctly answers 409, but the website expects a list of error messages in the answer and shows "This page couldn't load" instead of "not available". The most likely error a real guest meets. | `guest-books-a-room.feature` |
| 15 | Medium | The home page shows only the first three rooms (`rooms.slice(0, 3)` in the website code) and there is no other room list: a room the B&B adds later is never offered to guests | `guest-books-a-room.feature` |
| 16 | Low | Accessibility: form labels not linked to their inputs, so screen readers can't name the fields: "Check In" / "Check Out" on the home page, "Message" in the contact form (points to `message`, the field is `description`) | Noted; the page objects use position or test ids |
| 17 | Low | The admin login page shows a "Logout" button although nobody is logged in | Noted |
| 18 | Low | `PUT /api/branding` rejects the logo URL the service itself ships (`/images/rbp-logo.jpg`: "Url should be a correct url format"), so the default branding can't be saved back unchanged | Noted |

Design notes (not bugs, but worth knowing): impossible stays (checkout not after check-in) give
409 instead of 400; a booking without `depositpaid` is stored as `false`; `fieldErrors` don't
say which field a message belongs to; a contact message's name only must not be blank (one
letter is accepted); logging out of the admin area leads to the B&B home page; the admin's
booking list shows nights × room price, without the £40 of fees the guest pays; the website caches
the branding for 60 seconds, so a change made through the API shows up after about a minute.

## Project layout

```
playwright.config.js     runner settings: projects api, ui, bdd and e2e (bdd and e2e after api), base URL, reporters
jsconfig.json            type checking for plain JavaScript
compose.yaml             local copy of the app: 7 services, only the website (port 3003) published
src/config.js            base URL and the demo admin account
src/fixtures.js          test fixtures (logged-in admin, API clients, test data with cleanup) and expect with toMatchSchema
src/api/auth-client.js   calls to /api/auth (login, validate, logout)
src/api/room-client.js   calls to /api/room (list, get, create, update, delete)
src/api/booking-client.js  calls to /api/booking (create, get, list, summary, update, delete)
src/api/message-client.js  calls to /api/message (create, list, delete)
src/data/rooms.js        room rules (types, price range) and the faker-based buildRoom()
src/data/bookings.js     booking rules (name/phone lengths), date helpers, buildBooking()
src/schemas.js           loads the JSON schemas into ajv, turns errors into readable lines
src/matchers.js          the custom matcher toMatchSchema
schemas/                 JSON schemas of the API responses
src/data/messages.js     contact message rules (subject/message lengths) and buildMessage()
src/pages/               page objects: home page, reservation page, contact form, calendar, admin pages
features/                Gherkin feature files: booking, admin rooms, contact form
features/steps/          step definitions per area and the BDD fixtures (page objects, admin login, scenario data)
tests/api/               API tests (no browser)
tests/e2e/               end-to-end flows across API and website
tests/ui/                browser tests
.github/workflows/tests.yml  CI: app in Docker, typecheck, all tests, HTML report
```

## What this project will cover next

- Load tests with k6

## Requirements

- Node.js 26 LTS (see `.nvmrc`)
- Docker Desktop (for the local copy of the app)

## Test data

Only the demo admin account published by the Restful Booker Platform and made-up data.
No real personal data.

## License

[MIT](LICENSE)
