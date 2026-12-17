// @ts-check
import { faker } from '@faker-js/faker';
import { buildContact } from './bookings.js';

/** Length limits of the message service (subject and message text); name only must not be blank. */
export const SUBJECT_LENGTH = /** @type {const} */ ({ min: 5, max: 100 });
export const DESCRIPTION_LENGTH = /** @type {const} */ ({ min: 20, max: 2000 });

/**
 * What the contact form sends (POST /api/message).
 * @typedef {object} ContactMessage
 * @property {string} name
 * @property {string} email
 * @property {string} phone
 * @property {string} subject
 * @property {string} description the "Message" field of the form
 */

/**
 * A valid contact message from a made-up guest; pass only what a test is about.
 * @param {Partial<ContactMessage>} [overrides]
 * @returns {ContactMessage}
 */
export function buildMessage(overrides = {}) {
  return {
    name: faker.person.fullName(),
    ...buildContact(),
    subject: faker.lorem.sentence({ min: 2, max: 5 }).slice(0, SUBJECT_LENGTH.max).padEnd(SUBJECT_LENGTH.min, '.'),
    description: faker.lorem.paragraph().padEnd(DESCRIPTION_LENGTH.min, '.'),
    ...overrides,
  };
}
