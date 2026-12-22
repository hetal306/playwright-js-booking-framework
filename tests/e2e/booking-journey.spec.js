// @ts-check
import { test, expect } from '../../src/fixtures.js';
import { schemas } from '../../src/schemas.js';
import { buildBooking, buildGuest, futureStay } from '../../src/data/bookings.js';
import { ReservationPage } from '../../src/pages/reservation-page.js';
import { AdminRoomPage } from '../../src/pages/admin-room-page.js';
import { AdminReportPage } from '../../src/pages/admin-report-page.js';

test('a booking a guest makes on the website reaches the API and the admin pages', async ({
  page, adminPage, createRoom, adminBookingClient, deleteBookingsOfRoom, deleteMessagesFrom,
}) => {
  const room = await createRoom({ roomPrice: 95 });
  deleteBookingsOfRoom(room.roomid);
  const stay = futureStay(3);
  const guest = buildGuest();
  deleteMessagesFrom(`${guest.firstname} ${guest.lastname}`);

  await test.step('guest books the room on the website', async () => {
    const reservationPage = new ReservationPage(page);
    await reservationPage.open(room.roomid, stay);
    await reservationPage.reserve(guest);
    await expect(reservationPage.confirmationHeading).toBeVisible();
  });

  const booking = await test.step('the booking service stored it as entered', async () => {
    const response = await adminBookingClient.listForRoom(room.roomid);
    await expect(response).toMatchSchema(schemas.bookingList);
    const { bookings } = await response.json();
    expect(bookings).toEqual([expect.objectContaining({
      roomid: room.roomid, firstname: guest.firstname, lastname: guest.lastname, bookingdates: stay,
    })]);
    return bookings[0];
  });

  await test.step('admin finds it under the room, priced nights × room price', async () => {
    const adminRoomPage = new AdminRoomPage(adminPage);
    await adminRoomPage.open(room.roomid);
    await expect(adminRoomPage.booking(guest.lastname).locator('p')).toHaveText([
      guest.firstname, guest.lastname, String(3 * room.roomPrice), String(booking.depositpaid), stay.checkin, stay.checkout,
    ]);
  });

  await test.step('admin finds it in the report calendar', async () => {
    const reportPage = new AdminReportPage(adminPage);
    await reportPage.open();
    await reportPage.calendar.showMonthOf(stay.checkin);
    await expect(reportPage.calendar.event(`${guest.firstname} ${guest.lastname} - Room: ${room.roomName}`)).toBeVisible();
  });
});

test('the admin changes and then deletes a booking in the admin pages; the API follows', async ({
  adminPage, createRoom, createBooking, adminBookingClient,
}) => {
  const room = await createRoom();
  const booking = await createBooking(room.roomid);
  const { firstname, lastname, bookingdates } = buildBooking(room.roomid);
  const adminRoomPage = new AdminRoomPage(adminPage);

  await test.step('admin changes guest name and dates in place', async () => {
    await adminRoomPage.open(room.roomid);
    await adminRoomPage.editBooking(booking.lastname, { firstname, lastname, bookingdates });
    await expect(adminRoomPage.booking(lastname)).toBeVisible();
  });

  await test.step('the API returns the changed booking', async () => {
    const response = await adminBookingClient.get(booking.bookingid);
    await expect(response).toMatchSchema(schemas.booking);
    expect(await response.json()).toEqual({ ...booking, firstname, lastname, bookingdates });
  });

  await test.step('admin deletes it; the API no longer has it', async () => {
    await adminRoomPage.deleteBooking(lastname);
    await expect(adminRoomPage.booking(lastname)).toHaveCount(0);
    expect((await adminBookingClient.get(booking.bookingid)).status()).toBe(404);
  });
});

test('days booked through the API are shown to guests as unavailable, without guest data', async ({
  page, request, createRoom, createBooking,
}) => {
  const room = await createRoom();
  const { bookingdates } = await createBooking(room.roomid);

  await test.step('the public room report gives only the dates', async () => {
    const response = await request.get(`/api/report/room/${room.roomid}`);
    expect(await response.json()).toEqual({
      report: [{ start: bookingdates.checkin, end: bookingdates.checkout, title: 'Unavailable' }],
    });
  });

  await test.step('the guest calendar marks the days as unavailable', async () => {
    const reservationPage = new ReservationPage(page);
    await reservationPage.open(room.roomid, futureStay());
    await reservationPage.calendar.showMonthOf(bookingdates.checkin);
    await expect(reservationPage.calendar.event('Unavailable')).toBeVisible();
  });
});
