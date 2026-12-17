// @ts-check
import { Given, When, Then } from './fixtures.js';
import { expect } from '../../src/fixtures.js';
import { schemas } from '../../src/schemas.js';
import { ROOM_TYPES } from '../../src/data/rooms.js';
import { buildGuest, futureStay } from '../../src/data/bookings.js';

/** @typedef {import('playwright-bdd').DataTable} DataTable */

Given('the B&B has a {word} room for £{int} per night', async ({ createRoom, deleteBookingsOfRoom, story }, type, roomPrice) => {
  if (!ROOM_TYPES.includes(type)) throw new Error(`Unknown room type "${type}", use one of ${ROOM_TYPES.join(', ')}`);
  story.room = await createRoom({ type, roomPrice });
  deleteBookingsOfRoom(story.room.roomid);
});

Given('the room is already booked for a stay of {int} nights', async ({ createBooking, story }, nights) => {
  story.stay = futureStay(nights);
  await createBooking(story.room.roomid, { bookingdates: story.stay });
});

When('the guest picks a stay of {int} nights on the home page', async ({ homePage, story }, nights) => {
  story.stay = futureStay(nights);
  await homePage.open();
  await homePage.chooseDates(story.stay);
});

When('the guest opens the room for a stay of {int} nights', async ({ reservationPage, story }, nights) => {
  story.stay = futureStay(nights);
  await reservationPage.open(story.room.roomid, story.stay);
});

When('the guest opens the room for the same dates', async ({ reservationPage, story }) => {
  await reservationPage.open(story.room.roomid, story.stay);
});

When('the guest reserves the room with their contact details', async ({ reservationPage, deleteMessagesFrom, story }) => {
  story.guest = buildGuest();
  // The website always sends email and phone, so every booking also posts an admin message.
  deleteMessagesFrom(`${story.guest.firstname} ${story.guest.lastname}`);
  await reservationPage.reserve(story.guest);
});

When('the guest reserves the room without filling in the form', async ({ reservationPage }) => {
  await reservationPage.reserveWithEmptyForm();
});

Then('the room is offered for these dates', async ({ homePage, story }) => {
  const { checkin, checkout } = story.stay;
  await expect(homePage.bookNowLink(story.room.roomid))
    .toHaveAttribute('href', `/reservation/${story.room.roomid}?checkin=${checkin}&checkout=${checkout}`);
});

Then('the price summary shows', async ({ reservationPage }, /** @type {DataTable} */ table) => {
  const expectedCells = table.hashes().flatMap((row) => [row.Item, row.Amount]);
  await expect(reservationPage.priceSummaryCells).toHaveText(expectedCells);
});

Then('the booking is confirmed for the chosen dates', async ({ reservationPage, story }) => {
  await expect(reservationPage.confirmationHeading).toBeVisible();
  await expect(reservationPage.confirmedDates(story.stay)).toBeVisible();
});

Then('the guest is asked for their first and last name', async ({ reservationPage }) => {
  // The messages come in no fixed order.
  for (const message of ['Firstname should not be blank', 'Lastname should not be blank']) {
    await expect(reservationPage.errorMessages.filter({ hasText: message })).toBeVisible();
  }
});

Then('the guest is told that the room is not available for these dates', async ({ reservationPage }) => {
  await expect(reservationPage.bookingPanel.getByRole('alert')).toBeVisible();
});

Then("the B&B has the booking under the guest's name", async ({ adminBookingClient, story }) => {
  const response = await adminBookingClient.listForRoom(story.room.roomid);
  await expect(response).toMatchSchema(schemas.bookingList);
  expect((await response.json()).bookings).toEqual([
    expect.objectContaining({
      roomid: story.room.roomid,
      firstname: story.guest.firstname,
      lastname: story.guest.lastname,
      bookingdates: story.stay,
    }),
  ]);
});

Then('the B&B has no booking for the room', async ({ adminBookingClient, story }) => {
  expect(await (await adminBookingClient.listForRoom(story.room.roomid)).json()).toEqual({ bookings: [] });
});
