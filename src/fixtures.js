// @ts-check
import { test as base, expect } from '@playwright/test';
import { AuthClient } from './api/auth-client.js';
import { RoomClient } from './api/room-client.js';
import { adminCredentials } from './config.js';
import { buildRoom } from './data/rooms.js';

/** @typedef {import('@playwright/test').APIRequestContext} APIRequestContext */
/** @typedef {import('@playwright/test').PlaywrightTestArgs & import('@playwright/test').PlaywrightTestOptions} BuiltInTestFixtures */
/** @typedef {import('@playwright/test').PlaywrightWorkerArgs & import('@playwright/test').PlaywrightWorkerOptions} BuiltInWorkerFixtures */
/** @typedef {import('./data/rooms.js').RoomData} RoomData */
/** @typedef {import('./data/rooms.js').Room} Room */

/**
 * @typedef {object} ApiFixtures
 * @property {AuthClient} authClient auth service, not logged in
 * @property {string} adminToken a fresh admin token, logged out after the test
 * @property {APIRequestContext} adminRequest sends the admin token cookie with every call
 * @property {RoomClient} roomClient room service, not logged in
 * @property {RoomClient} adminRoomClient room service as admin
 * @property {number[]} createdRoomIds rooms deleted after the test; push ids of rooms created by hand
 * @property {(overrides?: Partial<RoomData>) => Promise<Room>} createRoom
 *   creates a valid room (random data + overrides) as admin; deleted after the test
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

  roomClient: async ({ request }, use) => {
    await use(new RoomClient(request));
  },

  adminRoomClient: async ({ adminRequest }, use) => {
    await use(new RoomClient(adminRequest));
  },

  // Teardown runs even when the test fails, so no test room is left behind.
  // 404 is fine: the test may have deleted the room itself.
  createdRoomIds: async ({ adminRoomClient }, use) => {
    /** @type {number[]} */
    const ids = [];
    await use(ids);
    for (const id of ids) {
      const response = await adminRoomClient.delete(id);
      if (![202, 404].includes(response.status())) {
        console.warn(`Cleanup: deleting room ${id} returned HTTP ${response.status()}`);
      }
    }
  },

  createRoom: async ({ adminRoomClient, createdRoomIds }, use) => {
    await use(async (overrides) => {
      const response = await adminRoomClient.create(buildRoom(overrides));
      expect(response.status(), 'room created').toBe(201);
      /** @type {Room} */
      const room = await response.json();
      createdRoomIds.push(room.roomid);
      return room;
    });
  },
};

export const test = base.extend(apiFixtures);
export { expect };
