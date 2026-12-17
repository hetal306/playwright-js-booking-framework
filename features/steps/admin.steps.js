// @ts-check
import { Given, When, Then } from './fixtures.js';
import { expect } from '../../src/fixtures.js';
import { adminCredentials } from '../../src/config.js';
import { asRoomType, uniqueRoomName } from '../../src/data/rooms.js';
import { futureStay } from '../../src/data/bookings.js';

/**
 * Features as a feature file lists them, e.g. "WiFi, TV". The admin room list shows them the same
 * way, in the order of the checkboxes (WiFi, TV, Radio, Refreshments, Safe, Views).
 * @param {string} text
 */
function featureList(text) {
  return text.split(',').map((feature) => feature.trim()).filter(Boolean);
}

Given('the admin is on the login page', async ({ adminLoginPage }) => {
  await adminLoginPage.open();
});

Given('the admin is logged in', async ({ logInAsAdmin }) => {
  await logInAsAdmin();
});

When('the admin logs in with the demo account', async ({ adminLoginPage }) => {
  await adminLoginPage.login(adminCredentials);
});

When('the admin logs in with a wrong password', async ({ adminLoginPage }) => {
  await adminLoginPage.login({ username: adminCredentials.username, password: `${adminCredentials.password}-wrong` });
});

When('the admin logs out', async ({ adminRoomsPage }) => {
  await adminRoomsPage.logoutButton.click();
});

When('the admin adds a {word} room for £{int} per night with {string}', async ({ adminRoomsPage, deleteRoomsNamed, story }, type, roomPrice, features) => {
  story.adminRoom = { roomName: uniqueRoomName(), type: asRoomType(type), accessible: false, roomPrice, features: featureList(features) };
  deleteRoomsNamed(story.adminRoom.roomName);
  await adminRoomsPage.open();
  await adminRoomsPage.addRoom(story.adminRoom);
});

When('the admin adds a room named {string} for £{int} per night', async ({ adminRoomsPage, deleteRoomsNamed, story }, roomName, roomPrice) => {
  story.adminRoom = { roomName, type: 'Single', accessible: false, roomPrice, features: [] };
  // Should the room be created after all, it is still removed.
  if (roomName) deleteRoomsNamed(roomName);
  await adminRoomsPage.open();
  await adminRoomsPage.addRoom(story.adminRoom);
});

When('the admin changes the price of the room to £{int}', async ({ adminRoomPage, story }, roomPrice) => {
  await adminRoomPage.open(story.room.roomid);
  await adminRoomPage.changePrice(roomPrice);
});

When('the admin removes the room', async ({ adminRoomsPage, story }) => {
  await adminRoomsPage.open();
  await adminRoomsPage.deleteRoom(story.room.roomName);
});

Then('the admin sees the list of rooms', async ({ page, adminRoomsPage }) => {
  await expect(page).toHaveURL(/\/admin\/rooms$/);
  await expect(adminRoomsPage.rooms.first()).toBeVisible();
});

Then("the admin is back on the B&B's home page", async ({ page, baseURL }) => {
  await expect(page).toHaveURL(`${baseURL}/`);
});

Then('the admin pages ask for a login again', async ({ adminRoomsPage, adminLoginPage }) => {
  await adminRoomsPage.open();
  await expect(adminLoginPage.heading).toBeVisible();
  await expect(adminRoomsPage.rooms).toHaveCount(0);
});

Then('the admin is told that the credentials are invalid', async ({ adminLoginPage }) => {
  await expect(adminLoginPage.errorMessage).toHaveText('Invalid credentials');
  await expect(adminLoginPage.heading).toBeVisible();
});

Then('the admin is told {string}', async ({ adminRoomsPage }, message) => {
  await expect(adminRoomsPage.errorMessages).toContainText(message);
});

Then('the room list shows the new room as {word} for {int} with {string}', async ({ adminRoomsPage, story }, type, roomPrice, features) => {
  // Columns: room name, type, accessible, price, features.
  await expect(adminRoomsPage.room(story.adminRoom.roomName).locator('p'))
    .toHaveText([story.adminRoom.roomName, type, 'false', String(roomPrice), features]);
});

Then('the room details show a price of {int}', async ({ adminRoomPage }, roomPrice) => {
  await expect(adminRoomPage.priceText).toHaveText(`Room price: ${roomPrice}`);
});

Then('the room is no longer in the room list', async ({ adminRoomsPage, story }) => {
  await expect(adminRoomsPage.room(story.room.roomName)).toHaveCount(0);
});

Then('the room is no longer offered to guests', async ({ roomClient, story }) => {
  expect(await roomClient.listRooms()).not.toContainEqual(expect.objectContaining({ roomid: story.room.roomid }));
});

// Used for rooms created through the API (story.room) and in the admin pages (story.adminRoom).
Then('guests see the room for £{int} per night', async ({ roomClient, reservationPage, story }, roomPrice) => {
  const roomName = story.adminRoom?.roomName ?? story.room.roomName;
  const room = (await roomClient.listRooms()).find((r) => r.roomName === roomName);
  if (!room) throw new Error(`Room "${roomName}" is not in the public room list`);
  await reservationPage.open(room.roomid, futureStay());
  await expect(reservationPage.nightlyPrice).toHaveText(`£${roomPrice}`);
});
