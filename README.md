# Playwright JS Booking Framework

Test automation in **Playwright + JavaScript** for the
[Restful Booker Platform](https://github.com/mwinteringham/restful-booker-platform),
a hotel booking practice app with a website, an admin area and a REST API
([public demo](https://automationintesting.online)).

> **Status: early.** Playwright is set up with the first UI tests; they run against the public
> demo or a local Docker copy of the app.
> This README grows with each step and describes only what already works.

## What works today

- UI tests for the home page (B&B name, room cards with type, price and booking link),
  run with Playwright Test in Chromium
- Plain JavaScript with `// @ts-check` + JSDoc: `npm run typecheck` reports type mistakes
  without converting the project to TypeScript
- HTML report, plus trace and screenshot for failed tests
- The whole app in Docker on your machine (`compose.yaml`), started with one command that waits
  until every service is healthy

## Quick start

```bash
npm ci                              # install the exact versions from package-lock.json
npx playwright install chromium     # download the browser
npm test                            # run all tests (headless)
```

| Command | What it does |
| --- | --- |
| `npm test` | Run all tests |
| `npm run test:ui` | Playwright UI mode: pick tests, watch them run, time-travel through each step |
| `npm run report` | Open the last HTML report |
| `npm run typecheck` | Check types in all `.js` files |
| `npm run app:up` | Start the local copy of the app in Docker, wait until it is healthy |
| `npm run test:local` | Run all tests against the local copy (http://localhost:3003) |
| `npm run app:logs` | Follow the app's logs |
| `npm run app:down` | Stop and remove the local copy (its data is reset on the next start) |

## Where the tests run

By default the tests run against the public demo (https://automationintesting.online). It is
shared with everyone, so its data can change at any time. For stable, repeatable runs use a
local copy:

```bash
npm run app:up        # first start pulls the images; on Apple Silicon allow ~2 minutes
npm run test:local
npm run app:down
```

The local copy uses the images the app's author publishes on Docker Hub. They are built for
amd64 only; on Apple Silicon, Docker Desktop emulates them, which makes the start slow.
Any other copy: set `BASE_URL`, e.g. `BASE_URL=http://localhost:3003 npx playwright test`.

## Project layout

```
playwright.config.js   runner settings: test folder, base URL, reporters, browser
jsconfig.json          type checking for plain JavaScript
compose.yaml           local copy of the app: 7 services, only the website (port 3003) published
tests/ui/              browser tests
```

## What this project will cover next

- BDD: Gherkin feature files run by Playwright (playwright-bdd)
- API tests: rooms and bookings CRUD, auth, JSON schema validation, negative tests, generated test data
- End-to-end flows that mix API and UI
- Load tests with k6
- GitHub Actions with an HTML test report

## Requirements

- Node.js 26 LTS (see `.nvmrc`)
- Docker Desktop (only for the local copy of the app)

## Test data

Only the demo admin account published by the Restful Booker Platform and made-up data.
No real personal data.

## License

[MIT](LICENSE)
