# Playwright JS Booking Framework

Test automation in **Playwright + JavaScript** for the
[Restful Booker Platform](https://github.com/mwinteringham/restful-booker-platform),
a hotel booking practice app with a website, an admin area and a REST API
([public demo](https://automationintesting.online)).

> **Status: early.** UI tests for the home page and API tests for authentication, running against
> a local Docker copy of the app. This README grows with each step and describes only what
> already works.

## What works today

- **API tests for authentication** (14): login with the demo admin, rejected credentials,
  malformed requests, token validation, logout, and which endpoints need a token.
  Run with Playwright's built-in HTTP client, no browser.
- **UI tests for the home page** (2): B&B name, room cards with type, price and booking link,
  in Chromium.
- **Fixtures**: a test asks for `adminToken` or `adminRequest` and gets a logged-in admin;
  the token is logged out again after the test.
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

## Findings

Found while exploring the API; each one is covered by a test.

| Finding | Test |
| --- | --- |
| `GET /api/message/{id}` needs no token: contact-form messages (name, email, phone) are readable by anyone | `test.fail()` in `tests/api/auth.spec.js` |

## Project layout

```
playwright.config.js     runner settings: projects api + ui, base URL, reporters
jsconfig.json            type checking for plain JavaScript
compose.yaml             local copy of the app: 7 services, only the website (port 3003) published
src/config.js            base URL and the demo admin account
src/fixtures.js          test fixtures: authClient, adminToken, adminRequest
src/api/auth-client.js   calls to /api/auth (login, validate, logout)
tests/api/               API tests (no browser)
tests/ui/                browser tests
```

## What this project will cover next

- BDD: Gherkin feature files run by Playwright (playwright-bdd)
- API tests: rooms and bookings CRUD, JSON schema validation, generated test data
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
