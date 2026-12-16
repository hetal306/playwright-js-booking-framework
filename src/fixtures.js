// @ts-check
import { test as base, expect } from '@playwright/test';
import { AuthClient } from './api/auth-client.js';
import { adminCredentials } from './config.js';

/** @typedef {import('@playwright/test').APIRequestContext} APIRequestContext */
/** @typedef {import('@playwright/test').PlaywrightTestArgs & import('@playwright/test').PlaywrightTestOptions} BuiltInTestFixtures */
/** @typedef {import('@playwright/test').PlaywrightWorkerArgs & import('@playwright/test').PlaywrightWorkerOptions} BuiltInWorkerFixtures */

/**
 * @typedef {object} ApiFixtures
 * @property {AuthClient} authClient auth service, not logged in
 * @property {string} adminToken a fresh admin token, logged out after the test
 * @property {APIRequestContext} adminRequest sends the admin token cookie with every call
 */

/** @type {import('@playwright/test').Fixtures<ApiFixtures, {}, BuiltInTestFixtures, BuiltInWorkerFixtures>} */
const apiFixtures = {
  authClient: async ({ request }, use) => {
    await use(new AuthClient(request));
  },

  // Logs in through its own request context: a request context stores Set-Cookie like a
  // browser, so logging in through `request` would make every "anonymous" call send the token.
  adminToken: async ({ playwright, baseURL }, use) => {
    const context = await playwright.request.newContext({ baseURL });
    const auth = new AuthClient(context);
    const token = await auth.loginForToken(adminCredentials);
    await use(token);
    // Tokens stay in the auth service's DB until logout: don't leave one behind per test.
    await auth.logout(token);
    await context.dispose();
  },

  adminRequest: async ({ playwright, baseURL, adminToken }, use) => {
    const context = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { Cookie: `token=${adminToken}` },
    });
    await use(context);
    await context.dispose();
  },
};

export const test = base.extend(apiFixtures);
export { expect };
