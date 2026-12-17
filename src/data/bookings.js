// @ts-check
import { faker } from '@faker-js/faker';

/** An id no booking gets on the local copy (ids count up from 1). */
export const NO_SUCH_BOOKING_ID = 999999;

/** Length limits of the booking service validation (@Size). */
export const NAME_LENGTH = /** @type {const} */ ({ firstname: { min: 3, max: 18 }, lastname: { min: 3, max: 30 } });
export const PHONE_LENGTH = /** @type {const} */ ({ min: 11, max: 21 });

/**
 * Dates are plain `yyyy-MM-dd` strings, as the API sends and expects them.
 * @typedef {object} BookingDates
 * @property {string} checkin
 * @property {string} checkout
 */

/**
 * Request body of POST/PUT /api/booking. `email` and `phone` are optional; when both are sent,
 * the booking service also posts a "You have a new booking!" message to the message service.
 * @typedef {object} BookingData
 * @property {number} roomid
 * @property {string} firstname
 * @property {string} lastname
 * @property {boolean} depositpaid
 * @property {BookingDates} bookingdates
 * @property {string} [email]
 * @property {string} [phone]
 * @property {number} [bookingid] only on update, see BookingClient.update
 */

/** @typedef {Omit<BookingData, 'email' | 'phone'> & { bookingid: number }} Booking stored booking (no email/phone) */

/**
 * @param {string} isoDate yyyy-MM-dd
 * @param {number} days may be negative
 * @returns {string} yyyy-MM-dd
 */
export function addDays(isoDate, days) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** @returns {string} today in UTC, yyyy-MM-dd */
export function today() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * A stay in the future: check-in 30 to 300 days ahead, 1 to 7 nights unless given.
 * Each test books its own room, so random dates never clash with other tests.
 * @param {number} [nights]
 * @returns {BookingDates}
 */
export function futureStay(nights = faker.number.int({ min: 1, max: 7 })) {
  const checkin = addDays(today(), faker.number.int({ min: 30, max: 300 }));
  return { checkin, checkout: addDays(checkin, nights) };
}

/** @returns {{ firstname: string, lastname: string }} random names within the booking service limits */
function guestNames() {
  return {
    firstname: faker.person.firstName().padEnd(NAME_LENGTH.firstname.min, 'a').slice(0, NAME_LENGTH.firstname.max),
    lastname: faker.person.lastName().padEnd(NAME_LENGTH.lastname.min, 'a').slice(0, NAME_LENGTH.lastname.max),
  };
}

/**
 * A valid booking for `roomid` with random guest data and a future stay; no email/phone
 * (so no admin message is created) unless a test passes them.
 * @param {number} roomid
 * @param {Partial<BookingData>} [overrides]
 * @returns {BookingData}
 */
export function buildBooking(roomid, overrides = {}) {
  return {
    roomid,
    ...guestNames(),
    depositpaid: faker.datatype.boolean(),
    bookingdates: futureStay(),
    ...overrides,
  };
}

/**
 * Email and phone that pass the booking service validation. Made-up only: example.com is reserved.
 * @returns {{ email: string, phone: string }}
 */
export function buildContact() {
  return {
    email: faker.internet.email({ provider: 'example.com' }).toLowerCase(),
    phone: faker.string.numeric(PHONE_LENGTH.min),
  };
}

/** @typedef {{ firstname: string, lastname: string, email: string, phone: string }} Guest */

/**
 * A guest as the website's booking form asks for them: the form requires email and phone.
 * @returns {Guest}
 */
export function buildGuest() {
  return { ...guestNames(), ...buildContact() };
}
