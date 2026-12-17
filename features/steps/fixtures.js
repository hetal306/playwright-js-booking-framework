// @ts-check
import { test as bddBase, createBdd } from 'playwright-bdd';
import { apiFixtures } from '../../src/fixtures.js';
import { HomePage } from '../../src/pages/home-page.js';
import { ReservationPage } from '../../src/pages/reservation-page.js';

/** @typedef {import('../../src/data/rooms.js').Room} Room */
/** @typedef {import('../../src/data/bookings.js').BookingDates} BookingDates */
/** @typedef {import('../../src/data/bookings.js').Guest} Guest */

/**
 * What earlier steps of a scenario created, for the later steps. Filled step by step: a step that
 * reads a field relies on the scenario having a step that sets it.
 * @typedef {object} BookingStory
 * @property {Room} room
 * @property {BookingDates} stay
 * @property {Guest} guest
 */

/**
 * @typedef {object} BddFixtures
 * @property {HomePage} homePage
 * @property {ReservationPage} reservationPage
 * @property {BookingStory} story
 */

/** @typedef {Parameters<typeof bddBase.extend<BddFixtures>>[0]} BddFixtureDefinitions */

/** @type {BddFixtureDefinitions} */
const bddFixtures = {
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  reservationPage: async ({ page }, use) => {
    await use(new ReservationPage(page));
  },
  story: async ({}, use) => {
    await use(/** @type {BookingStory} */ ({}));
  },
};

export const test = bddBase.extend(apiFixtures).extend(bddFixtures);
export const { Given, When, Then } = createBdd(test);
