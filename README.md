# Playwright JS Booking Framework

Test automation in **Playwright + JavaScript** for the
[Restful Booker Platform](https://github.com/mwinteringham/restful-booker-platform),
a hotel booking practice app with a website, an admin area and a REST API
([public demo](https://automationintesting.online)).

> **Status: early.** Playwright is set up with the first UI tests against the public demo.
> This README grows with each step and describes only what already works.

## What works today

- UI tests for the home page (B&B name, room cards with type, price and booking link),
  run with Playwright Test in Chromium
- Plain JavaScript with `// @ts-check` + JSDoc: `npm run typecheck` reports type mistakes
  without converting the project to TypeScript
- HTML report, plus trace and screenshot for failed tests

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

The tests run against the public demo (https://automationintesting.online) by default;
the environment variable `BASE_URL` points them at another copy of the app.

## Project layout

```
playwright.config.js   runner settings: test folder, base URL, reporters, browser
jsconfig.json          type checking for plain JavaScript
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

## Test data

Only the demo admin account published by the Restful Booker Platform and made-up data.
No real personal data.

## License

[MIT](LICENSE)
