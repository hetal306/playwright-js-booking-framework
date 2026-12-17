// @ts-check
import { test, expect } from '../../src/fixtures.js';
import { addDays, buildBooking, futureStay, today } from '../../src/data/bookings.js';
import { NO_SUCH_ROOM_ID } from '../../src/data/rooms.js';

/**
 * @param {string} checkin
 * @param {number} fromDay offset of the new check-in from `checkin`
 * @param {number} toDay offset of the new checkout from `checkin`
 */
function stay(checkin, fromDay, toDay) {
  return { checkin: addDays(checkin, fromDay), checkout: addDays(checkin, toDay) };
}

test.describe('Bookings API: overlapping stays in the same room', () => {
  // Existing stay: day 0 to day 2 (two nights). The room is free again on day 2.
  const clashes = [
    { title: 'the same dates', from: 0, to: 2 },
    { title: 'a stay that starts during it', from: 1, to: 3 },
    { title: 'a stay that ends during it', from: -1, to: 1 },
    { title: 'a stay inside it', from: 0, to: 1 },
    { title: 'a stay around it', from: -1, to: 3 },
  ];
  for (const { title, from, to } of clashes) {
    test(`rejects ${title} with 409`, async ({ createRoom, createBooking, bookingClient, createdBookingIds }) => {
      const room = await createRoom();
      const { checkin } = futureStay();
      await createBooking(room.roomid, { bookingdates: stay(checkin, 0, 2) });

      const response = await bookingClient.create(buildBooking(room.roomid, { bookingdates: stay(checkin, from, to) }));
      if (response.status() === 201) createdBookingIds.push((await response.json()).bookingid);

      expect(response.status()).toBe(409);
    });
  }

  const noClashes = [
    { title: 'a stay that starts on its checkout day', from: 2, to: 4 },
    { title: 'a stay a week earlier', from: -9, to: -7 },
  ];
  for (const { title, from, to } of noClashes) {
    test(`accepts ${title}`, async ({ createRoom, createBooking }) => {
      const room = await createRoom();
      const { checkin } = futureStay();
      await createBooking(room.roomid, { bookingdates: stay(checkin, 0, 2) });

      const booking = await createBooking(room.roomid, { bookingdates: stay(checkin, from, to) });

      expect(booking.bookingdates).toEqual(stay(checkin, from, to));
    });
  }

  test('accepts the same dates in another room', async ({ createRoom, createBooking }) => {
    const [roomA, roomB] = [await createRoom(), await createRoom()];
    const dates = futureStay();
    await createBooking(roomA.roomid, { bookingdates: dates });

    const booking = await createBooking(roomB.roomid, { bookingdates: dates });

    expect(booking.bookingdates).toEqual(dates);
  });
});

test.describe('Bookings API: invalid dates', () => {
  // The service answers impossible stays with 409 Conflict, not 400; unreadable dates with 400.
  const invalidStays = [
    { title: 'checkout on the check-in day', bookingdates: stay('2030-06-10', 0, 0), status: 409 },
    { title: 'checkout before check-in', bookingdates: stay('2030-06-10', 0, -3), status: 409 },
    { title: 'dates in dd/MM/yyyy format', bookingdates: { checkin: '10/06/2030', checkout: '12/06/2030' }, status: 400 },
    { title: 'a date that does not exist (30 February)', bookingdates: { checkin: '2030-02-30', checkout: '2030-03-02' }, status: 400 },
  ];
  for (const { title, bookingdates, status } of invalidStays) {
    test(`rejects ${title} with ${status}`, async ({ createRoom, bookingClient, adminBookingClient }) => {
      const room = await createRoom();

      const response = await bookingClient.create(buildBooking(room.roomid, { bookingdates }));

      expect(response.status()).toBe(status);
      expect(await (await adminBookingClient.listForRoom(room.roomid)).json()).toEqual({ bookings: [] });
    });
  }
});

test.describe('Bookings API: known issues', () => {
  // Found while exploring (Dec 2026): the conflict check moves the new check-in one day later, so
  // a stay ending on the day another starts is rejected, while the mirror case is accepted.
  test('accepts a stay that ends on the check-in day of another', async ({ createRoom, createBooking, bookingClient, createdBookingIds }) => {
    test.fail(true, 'Known issue: asymmetric conflict check rejects a back-to-back stay before an existing one');
    const room = await createRoom();
    const { checkin } = futureStay();
    await createBooking(room.roomid, { bookingdates: stay(checkin, 0, 2) });

    const response = await bookingClient.create(buildBooking(room.roomid, { bookingdates: stay(checkin, -2, 0) }));
    if (response.status() === 201) createdBookingIds.push((await response.json()).bookingid);

    expect(response.status()).toBe(201);
  });

  // Found while exploring (Dec 2026): the conflict check uses the bookingid from the body (0 when
  // left out) instead of the URL, so a booking conflicts with its own dates.
  test('an update without bookingid in the body keeps its own dates', async ({ createRoom, createBooking, adminBookingClient }) => {
    test.fail(true, 'Known issue: update without bookingid in the body conflicts with itself (409)');
    const room = await createRoom();
    const booking = await createBooking(room.roomid);

    const response = await adminBookingClient.update(booking.bookingid, buildBooking(room.roomid, { bookingdates: booking.bookingdates }));

    expect(response.status()).toBe(200);
  });

  test('a stay in the past is rejected', async ({ createRoom, bookingClient, createdBookingIds }) => {
    test.fail(true, 'Known issue: bookings with past dates are accepted (201)');
    const room = await createRoom();
    const checkin = addDays(today(), -30);

    const response = await bookingClient.create(buildBooking(room.roomid, { bookingdates: stay(checkin, 0, 2) }));
    if (response.status() === 201) createdBookingIds.push((await response.json()).bookingid);

    expect([400, 409]).toContain(response.status());
  });

  test('a booking for a room that does not exist is rejected', async ({ bookingClient, createdBookingIds }) => {
    test.fail(true, 'Known issue: the booking service never checks that the room exists (201)');

    const response = await bookingClient.create(buildBooking(NO_SUCH_ROOM_ID));
    if (response.status() === 201) createdBookingIds.push((await response.json()).bookingid);

    expect([400, 404, 409]).toContain(response.status());
  });

  test('a booking without dates is rejected with 400', async ({ createRoom, bookingClient, createdBookingIds }) => {
    test.fail(true, 'Known issue: missing bookingdates answers 500');
    const room = await createRoom();

    const response = await bookingClient.create(buildBooking(room.roomid, { bookingdates: undefined }));
    if (response.status() === 201) createdBookingIds.push((await response.json()).bookingid);

    expect(response.status()).toBe(400);
  });
});
