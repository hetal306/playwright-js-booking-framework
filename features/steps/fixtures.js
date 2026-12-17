// @ts-check
import { test as bddBase, createBdd } from 'playwright-bdd';
import { apiFixtures } from '../../src/fixtures.js';
import { HomePage } from '../../src/pages/home-page.js';
import { ReservationPage } from '../../src/pages/reservation-page.js';
import { ContactForm } from '../../src/pages/contact-form.js';
import { AdminLoginPage } from '../../src/pages/admin-login-page.js';
import { AdminRoomsPage } from '../../src/pages/admin-rooms-page.js';
import { AdminRoomPage } from '../../src/pages/admin-room-page.js';
import { AdminMessagesPage } from '../../src/pages/admin-messages-page.js';

/** @typedef {import('../../src/data/rooms.js').Room} Room */
/** @typedef {import('../../src/data/bookings.js').BookingDates} BookingDates */
/** @typedef {import('../../src/data/bookings.js').Guest} Guest */
/** @typedef {import('../../src/data/messages.js').ContactMessage} ContactMessage */
/** @typedef {import('../../src/pages/admin-rooms-page.js').AdminRoomInput} AdminRoomInput */

/**
 * What earlier steps of a scenario created, for the later steps. Filled step by step: a step that
 * reads a field relies on the scenario having a step that sets it.
 * @typedef {object} ScenarioStory
 * @property {Room} room a room created through the API
 * @property {BookingDates} stay
 * @property {Guest} guest
 * @property {AdminRoomInput} adminRoom a room the admin entered in the admin pages
 * @property {ContactMessage} message a message sent through the contact form
 */

/**
 * @typedef {object} BddFixtures
 * @property {HomePage} homePage
 * @property {ReservationPage} reservationPage
 * @property {ContactForm} contactForm
 * @property {AdminLoginPage} adminLoginPage
 * @property {AdminRoomsPage} adminRoomsPage
 * @property {AdminRoomPage} adminRoomPage
 * @property {AdminMessagesPage} adminMessagesPage
 * @property {ScenarioStory} story
 * @property {() => Promise<void>} logInAsAdmin
 *   gives the browser the admin token cookie, as the login form would; the token is logged out after the test
 */

const apiTest = bddBase.extend(apiFixtures);

/** @typedef {Parameters<typeof apiTest.extend<BddFixtures>>[0]} BddFixtureDefinitions */

/** @type {BddFixtureDefinitions} */
const bddFixtures = {
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  reservationPage: async ({ page }, use) => {
    await use(new ReservationPage(page));
  },
  contactForm: async ({ page }, use) => {
    await use(new ContactForm(page));
  },
  adminLoginPage: async ({ page }, use) => {
    await use(new AdminLoginPage(page));
  },
  adminRoomsPage: async ({ page }, use) => {
    await use(new AdminRoomsPage(page));
  },
  adminRoomPage: async ({ page }, use) => {
    await use(new AdminRoomPage(page));
  },
  adminMessagesPage: async ({ page }, use) => {
    await use(new AdminMessagesPage(page));
  },
  logInAsAdmin: async ({ context, adminToken, baseURL }, use) => {
    await use(async () => {
      await context.addCookies([{ name: 'token', value: adminToken, url: /** @type {string} */ (baseURL) }]);
    });
  },
  story: async ({}, use) => {
    await use(/** @type {ScenarioStory} */ ({}));
  },
};

export const test = apiTest.extend(bddFixtures);
export const { Given, When, Then } = createBdd(test);
