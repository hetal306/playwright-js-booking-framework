# Playwright JS Booking Framework

Test automation in **Playwright + JavaScript** for the
[Restful Booker Platform](https://github.com/mwinteringham/restful-booker-platform),
a hotel booking practice app with a website, an admin area and a REST API
([public demo](https://automationintesting.online)).

> **Status: project setup.** No tests yet; this README grows with each step and
> describes only what already works.

## What this project will cover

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
