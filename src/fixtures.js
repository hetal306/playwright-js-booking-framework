// @ts-check
import { test as base, expect as baseExpect } from '@playwright/test';
import { AuthClient } from './api/auth-client.js';
import { RoomClient } from './api/room-client.js';
import { BookingClient } from './api/booking-client.js';
import { adminCredentials } from './config.js';
import { buildRoom } from './data/rooms.js';
import { buildBooking } from './data/bookings.js';
import { schemaMatchers } from './matchers.js';

/** @typedef {import('@playwright/test').APIRequestContext} APIRequestContext */
/** @typedef {import('@playwright/test').PlaywrightTestArgs & import('@playwright/test').PlaywrightTestOptions} BuiltInTestFixtures */
/** @typedef {import('@playwright/test').PlaywrightWorkerArgs & import('@playwright/test').PlaywrightWorkerOptions} BuiltInWorkerFixtures */
/** @typedef {import('./data/rooms.js').RoomData} RoomData */
/** @typedef {import('./data/rooms.js').Room} Room */
/** @typedef {import('./data/bookings.js').BookingData} BookingData */
/** @typedef {import('./data/bookings.js').Booking} Booking */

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
 * @property {BookingClient} bookingClient booking service, not logged in (enough to create)
 * @property {BookingClient} adminBookingClient booking service as admin
 * @property {number[]} createdBookingIds bookings deleted after the test; push ids of bookings created by hand
 * @property {(roomid: number, overrides?: Partial<BookingData>) => Promise<Booking>} createBooking
 *   creates a valid booking (random guest, future stay + overrides) as a guest; deleted after the test
 * @property {(guestName: string) => void} deleteMessagesFrom
 *   after the test, deletes the admin messages from this guest ("Firstname Lastname")
 * @property {(roomid: number) => void} deleteBookingsOfRoom
 *   after the test, deletes every booking of this room (for bookings made through the website)
 * @property {(roomName: string) => void} deleteRoomsNamed
 *   after the test, deletes the rooms with this name (for rooms created in the admin pages)
 */

/** @type {import('@playwright/test').Fixtures<ApiFixtures, {}, BuiltInTestFixtures, BuiltInWorkerFixtures>} */
export const apiFixtures = {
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

  bookingClient: async ({ request }, use) => {
    await use(new BookingClient(request));
  },

  adminBookingClient: async ({ adminRequest }, use) => {
    await use(new BookingClient(adminRequest));
  },

  createdBookingIds: async ({ adminBookingClient }, use) => {
    /** @type {number[]} */
    const ids = [];
    await use(ids);
    for (const id of ids) {
      const response = await adminBookingClient.delete(id);
      if (![202, 404].includes(response.status())) {
        console.warn(`Cleanup: deleting booking ${id} returned HTTP ${response.status()}`);
      }
    }
  },

  createBooking: async ({ bookingClient, createdBookingIds }, use) => {
    await use(async (roomid, overrides) => {
      const response = await bookingClient.create(buildBooking(roomid, overrides));
      expect(response.status(), 'booking created').toBe(201);
      const { booking } = await response.json();
      createdBookingIds.push(booking.bookingid);
      return booking;
    });
  },

  // A booking with email and phone makes the booking service post a message to the admin inbox.
  deleteMessagesFrom: async ({ adminRequest }, use) => {
    /** @type {string[]} */
    const guestNames = [];
    await use((guestName) => {
      guestNames.push(guestName);
    });
    if (guestNames.length === 0) return;
    const { messages } = await (await adminRequest.get('/api/message')).json();
    for (const message of messages.filter((/** @type {{ name: string }} */ m) => guestNames.includes(m.name))) {
      await adminRequest.delete(`/api/message/${message.id}`);
    }
  },

  // Deleting a room leaves its bookings in the booking service, so they are removed by room.
  deleteBookingsOfRoom: async ({ adminBookingClient }, use) => {
    /** @type {number[]} */
    const roomIds = [];
    await use((roomid) => {
      roomIds.push(roomid);
    });
    for (const roomid of roomIds) {
      /** @type {{ bookings: Booking[] }} */
      const { bookings } = await (await adminBookingClient.listForRoom(roomid)).json();
      for (const booking of bookings) {
        await adminBookingClient.delete(booking.bookingid);
      }
    }
  },

  deleteRoomsNamed: async ({ adminRoomClient }, use) => {
    /** @type {string[]} */
    const roomNames = [];
    await use((roomName) => {
      roomNames.push(roomName);
    });
    if (roomNames.length === 0) return;
    for (const room of await adminRoomClient.listRooms()) {
      if (roomNames.includes(room.roomName)) {
        await adminRoomClient.delete(room.roomid);
      }
    }
  },
};

export const test = base.extend(apiFixtures);
export const expect = baseExpect.extend(schemaMatchers);
