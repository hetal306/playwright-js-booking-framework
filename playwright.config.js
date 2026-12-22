// @ts-check
import { defineConfig, devices } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';
import { baseURL } from './src/config.js';

const isCI = !!process.env.CI;

// `bddgen` turns the feature files into Playwright tests in .features-gen/, run by project "bdd".
const bddTestDir = defineBddConfig({
  features: 'features/*.feature',
  steps: 'features/steps/*.js',
});

export default defineConfig({
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  // "github" marks failed tests on the workflow run's page and in the commit's diff.
  reporter: isCI
    ? [['list'], ['html', { open: 'never' }], ['github']]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'api',
      testDir: './tests/api',
      // The room service creates a room in two steps (INSERT, then SELECT LAST_INSERT_ID()) on one
      // shared DB connection: two rooms created at the same time can both get the newer room back.
      // The booking service has the same race. API tests create data within milliseconds of each
      // other, so they run one at a time, and the browser projects that create data (bdd, e2e)
      // only start once they are done: with both running side by side, about one run in four got
      // a wrong answer. Browser workers all start at once and can collide too: createRoom and
      // createBooking then use the record they really created and note it in the report.
      workers: 1,
    },
    {
      name: 'ui',
      testDir: './tests/ui',
      use: { ...devices['Desktop Chrome'] },
    },
    // `--project=bdd` or `e2e` also runs the api project first; the npm scripts add `--no-deps`.
    {
      name: 'bdd',
      testDir: bddTestDir,
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['api'],
    },
    {
      name: 'e2e',
      testDir: './tests/e2e',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['api'],
    },
  ],
});
