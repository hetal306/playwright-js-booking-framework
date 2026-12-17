// @ts-check
import { faker } from '@faker-js/faker';

/** Allowed values of `type` (room service validation). */
export const ROOM_TYPES = /** @type {const} */ (['Single', 'Double', 'Twin', 'Family', 'Suite']);

/** The features the admin room form offers. */
export const ROOM_FEATURES = /** @type {const} */ (['WiFi', 'TV', 'Radio', 'Refreshments', 'Safe', 'Views']);

/** Allowed range of `roomPrice` (room service validation: @Min(1) @Max(999)). */
export const ROOM_PRICE = /** @type {const} */ ({ min: 1, max: 999 });

/** An id no room gets on the local copy (ids count up from 1). */
export const NO_SUCH_ROOM_ID = 999999;

/** Prefix of every room name this framework creates, so test data is easy to spot and remove. */
export const TEST_ROOM_PREFIX = 'QA-';

/** @typedef {typeof ROOM_TYPES[number]} RoomType */

/**
 * Request body of POST/PUT /api/room.
 * @typedef {object} RoomData
 * @property {string} roomName
 * @property {RoomType} type
 * @property {boolean} accessible
 * @property {string} image
 * @property {string} description
 * @property {string[]} features
 * @property {number} roomPrice
 */

/** @typedef {RoomData & { roomid: number }} Room */

/** @returns {string} e.g. "QA-7K2M9P"; duplicate names are accepted by the API, so uniqueness is ours to keep */
export function uniqueRoomName() {
  return TEST_ROOM_PREFIX + faker.string.alphanumeric({ length: 6, casing: 'upper' });
}

/**
 * A valid room with random values; pass only what a test cares about.
 * @param {Partial<RoomData>} [overrides]
 * @returns {RoomData}
 */
export function buildRoom(overrides = {}) {
  return {
    roomName: uniqueRoomName(),
    type: faker.helpers.arrayElement(ROOM_TYPES),
    accessible: faker.datatype.boolean(),
    image: '/images/room2.jpg',
    description: faker.lorem.sentence(),
    features: faker.helpers.arrayElements(ROOM_FEATURES, { min: 1, max: 3 }),
    roomPrice: faker.number.int(ROOM_PRICE),
    ...overrides,
  };
}

/**
 * A room type written in a feature file, checked against the allowed types.
 * @param {string} text
 * @returns {RoomType}
 */
export function asRoomType(text) {
  if (!(/** @type {readonly string[]} */ (ROOM_TYPES)).includes(text)) {
    throw new Error(`Unknown room type "${text}", use one of ${ROOM_TYPES.join(', ')}`);
  }
  return /** @type {RoomType} */ (text);
}
