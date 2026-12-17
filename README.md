# Playwright JS Booking Framework

Test automation in **Playwright + JavaScript** for the
[Restful Booker Platform](https://github.com/mwinteringham/restful-booker-platform),
a hotel booking practice app with a website, an admin area and a REST API
([public demo](https://automationintesting.online)).

> **Status: in progress.** 81 API tests (auth, rooms, bookings, response schemas) and 2 UI tests,
> running against a local Docker copy of the app; 13 bugs found so far (see [Findings](#findings)).
> This README grows with each step and describes only what already works.

## What works today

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
- API tests use Playwright's built-in HTTP client, no browser. They run one at a time because of
  a race condition in the app (see Findings).
- **Generated test data** with [faker](https://fakerjs.dev): `buildRoom()` makes a valid room with
  random values; a test overrides only what it is about, e.g. `buildRoom({ roomPrice: 999 })`.
  Test rooms are named `QA-XXXXXX`, so they are easy to spot. `buildBooking(roomId)` makes a guest
  with a stay 30 to 300 days ahead; every booking test books its own room, so dates never clash.
- **UI tests for the home page** (2): B&B name, room cards with type, price and booking link,
  in Chromium.
- **Fixtures**: a test asks for `adminToken` or `adminRequest` and gets a logged-in admin;
  the token is logged out again after the test. `createRoom()` and `createBooking()` create test
  data, and everything a test creates is deleted after it, **even when the test fails**
  (rooms, bookings, and the admin messages a booking causes).
- **Known issues as tests**: a bug found while exploring is pinned with `test.fail()`, so the run
  stays green while the bug exists and turns red when it is fixed (see [Findings](#findings)).
- Plain JavaScript with `// @ts-check` + JSDoc: `npm run typecheck` reports type mistakes
  without converting the project to TypeScript.
- HTML report, plus trace and screenshot for failed tests.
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
| `npm test` | Run all tests (API + UI) against the local copy |
| `npm run test:api` | Run only the API tests |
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

## Findings

Found while exploring the source and testing the API (Dec 2026). Where the "Test" column names a
file, the bug is pinned by a test marked `test.fail()`: the run stays green while the bug exists
and turns red once it is fixed, so the marker can be removed. Severity is my assessment for a
real B&B.

| # | Severity | Finding | Test |
| --- | --- | --- | --- |
| 1 | **High** | **SQL injection** in the public `GET /api/booking/summary?roomid=`: the id is glued into the SQL text, so `roomid=1 OR 1=1` returns the dates of every booking in every room. The admin booking list has the same flaw. | `bookings.spec.js` |
| 2 | **High** | `GET /api/message/{id}` needs no token: contact-form messages (name, email, phone) are readable by anyone (GDPR) | `auth.spec.js` |
| 3 | **High** | **Race condition**: two rooms (or bookings) created at the same moment can return the *other* record to one caller. The service inserts, then asks for "the last inserted id" on one connection shared by all requests. It showed up as tests getting the wrong room back and cleanup deleting the wrong room. | Not pinned: it happens at random (a `test.fail()` would be flaky). API tests run on one worker; to be measured with k6. |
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

Design notes (not bugs, but worth knowing): impossible stays (checkout not after check-in) give
409 instead of 400; a booking without `depositpaid` is stored as `false`; `fieldErrors` don't
say which field a message belongs to.

## Project layout

```
playwright.config.js     runner settings: projects api + ui, base URL, reporters
jsconfig.json            type checking for plain JavaScript
compose.yaml             local copy of the app: 7 services, only the website (port 3003) published
src/config.js            base URL and the demo admin account
src/fixtures.js          test fixtures (logged-in admin, API clients, test data with cleanup) and expect with toMatchSchema
src/api/auth-client.js   calls to /api/auth (login, validate, logout)
src/api/room-client.js   calls to /api/room (list, get, create, update, delete)
src/api/booking-client.js  calls to /api/booking (create, get, list, summary, update, delete)
src/data/rooms.js        room rules (types, price range) and the faker-based buildRoom()
src/data/bookings.js     booking rules (name/phone lengths), date helpers, buildBooking()
src/schemas.js           loads the JSON schemas into ajv, turns errors into readable lines
src/matchers.js          the custom matcher toMatchSchema
schemas/                 JSON schemas of the API responses
tests/api/               API tests (no browser)
tests/ui/                browser tests
```

## What this project will cover next

- BDD: Gherkin feature files run by Playwright (playwright-bdd)
- End-to-end flows that mix API and UI
- Load tests with k6
- GitHub Actions with an HTML test report

## Requirements

- Node.js 26 LTS (see `.nvmrc`)
- Docker Desktop (for the local copy of the app)

## Test data

Only the demo admin account published by the Restful Booker Platform and made-up data.
No real personal data.

## License

[MIT](LICENSE)
