// @ts-check
import { test, expect } from '../../src/fixtures.js';
import { tokenFrom } from '../../src/api/auth-client.js';
import { adminCredentials } from '../../src/config.js';
import { NO_SUCH_ROOM_ID } from '../../src/data/rooms.js';

const NOT_A_TOKEN = 'notavalidtoken00';

test.describe('POST /api/auth/login', () => {
  test('demo admin gets a token cookie and an empty body', async ({ authClient }) => {
    const response = await authClient.login(adminCredentials);

    expect(response.status()).toBe(200);
    expect(tokenFrom(response)).toMatch(/^[A-Za-z0-9]{16}$/);
    expect(response.headers()['set-cookie']).toContain('Path=/');
    expect(await response.text()).toBe('');

    await authClient.logout(/** @type {string} */ (tokenFrom(response)));
  });

  // RBP answers wrong credentials with 403, not 401, and sets no cookie.
  const rejectedCredentials = [
    { title: 'wrong password', credentials: { username: adminCredentials.username, password: 'not-the-password' } },
    { title: 'unknown user', credentials: { username: 'no-such-user', password: adminCredentials.password } },
    { title: 'username in upper case', credentials: { username: adminCredentials.username.toUpperCase(), password: adminCredentials.password } },
    { title: 'empty JSON object', credentials: {} },
  ];
  for (const { title, credentials } of rejectedCredentials) {
    test(`rejects ${title} with 403 and no token`, async ({ authClient }) => {
      const response = await authClient.login(credentials);

      expect(response.status()).toBe(403);
      expect(tokenFrom(response)).toBeUndefined();
    });
  }

  test('rejects a body that is not JSON with 400', async ({ request }) => {
    const response = await request.post('/api/auth/login', {
      headers: { 'Content-Type': 'application/json' },
      data: 'username=admin&password=password',
    });

    expect(response.status()).toBe(400);
  });

  test('rejects GET with 405', async ({ request }) => {
    const response = await request.get('/api/auth/login');

    expect(response.status()).toBe(405);
  });
});

test.describe('POST /api/auth/validate', () => {
  test('accepts a fresh token', async ({ authClient, adminToken }) => {
    const response = await authClient.validate(adminToken);

    expect(response.status()).toBe(200);
  });

  test('rejects an unknown token with 403', async ({ authClient }) => {
    const response = await authClient.validate(NOT_A_TOKEN);

    expect(response.status()).toBe(403);
  });
});

test.describe('POST /api/auth/logout', () => {
  test('invalidates the token; a second logout finds nothing', async ({ authClient }) => {
    const token = await authClient.loginForToken(adminCredentials);

    expect((await authClient.logout(token)).status()).toBe(200);
    expect((await authClient.validate(token)).status()).toBe(403);
    expect((await authClient.logout(token)).status()).toBe(404);
  });
});

test.describe('Endpoints that need a token', () => {
  test('booking list: 403 without a token, 200 with the admin token', async ({ request, adminRequest }) => {
    const anonymous = await request.get('/api/booking');
    expect(anonymous.status()).toBe(403);

    const asAdmin = await adminRequest.get('/api/booking');
    expect(asAdmin.status()).toBe(200);
    expect(await asAdmin.json()).toHaveProperty('bookings');
  });

  // An id that doesn't exist: with a valid token the request gets past the auth check
  // and ends in 404, so nothing is deleted in any of these calls.
  test('room delete: 403 without or with an invalid token, past auth with the admin token', async ({ request, adminRequest }) => {
    const anonymous = await request.delete(`/api/room/${NO_SUCH_ROOM_ID}`);
    expect(anonymous.status()).toBe(403);

    const invalidToken = await request.delete(`/api/room/${NO_SUCH_ROOM_ID}`, {
      headers: { Cookie: `token=${NOT_A_TOKEN}` },
    });
    expect(invalidToken.status()).toBe(403);

    const asAdmin = await adminRequest.delete(`/api/room/${NO_SUCH_ROOM_ID}`);
    expect(asAdmin.status()).toBe(404);
  });

  test('a logged-out token no longer opens the booking list', async ({ playwright, baseURL, authClient }) => {
    const token = await authClient.loginForToken(adminCredentials);
    await authClient.logout(token);

    const context = await playwright.request.newContext({ baseURL, extraHTTPHeaders: { Cookie: `token=${token}` } });
    const response = await context.get('/api/booking');
    await context.dispose();

    expect(response.status()).toBe(403);
  });

  // Known issue found while exploring (Dec 2026): the message service has no token check
  // on GET /message/{id}, so contact-form messages (name, email, phone) are readable by anyone.
  // test.fail() keeps the run green while the bug exists and turns red once it is fixed.
  test('message details are not readable without a token', async ({ request }) => {
    test.fail(true, 'Known issue: GET /api/message/{id} has no token check');

    const response = await request.get('/api/message/1');

    expect(response.status()).toBe(403);
  });
});
