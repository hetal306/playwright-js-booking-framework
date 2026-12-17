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
  reporter: [['list'], ['html', { open: 'never' }]],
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
      // One worker keeps API tests from creating rooms in parallel (README, "Findings").
      workers: 1,
    },
    {
      name: 'ui',
      testDir: './tests/ui',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'bdd',
      testDir: bddTestDir,
      use: { ...devices['Desktop Chrome'] },
      // Every scenario creates a room (same race as above); one at a time here as well, so at
      // most two rooms are created at once (one from the api project).
      workers: 1,
    },
  ],
});
