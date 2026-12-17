// @ts-check
import { test, expect } from '../../src/fixtures.js';
import { buildBooking, buildContact, NAME_LENGTH, PHONE_LENGTH, NO_SUCH_BOOKING_ID } from '../../src/data/bookings.js';
import { schemas } from '../../src/schemas.js';

test.describe('Bookings API: create, read, update, delete', () => {
  test('a guest books a room without a token', async ({ createRoom, bookingClient, createdBookingIds }) => {
    const room = await createRoom();
    const data = buildBooking(room.roomid);

    const response = await bookingClient.create(data);

    expect(response.status()).toBe(201);
    const body = await response.json();
    createdBookingIds.push(body.bookingid);
    await expect(response).toMatchSchema(schemas.bookingResponse);
    expect(body).toEqual({ bookingid: expect.any(Number), booking: { ...data, bookingid: body.bookingid } });
  });

  test('the admin reads a booking by id and in the list for its room', async ({ createRoom, createBooking, adminBookingClient }) => {
    const room = await createRoom();
    const booking = await createBooking(room.roomid);

    const byId = await adminBookingClient.get(booking.bookingid);
    expect(byId.status()).toBe(200);
    await expect(byId).toMatchSchema(schemas.booking);
    expect(await byId.json()).toEqual(booking);

    const list = await adminBookingClient.listForRoom(room.roomid);
    await expect(list).toMatchSchema(schemas.bookingList);
    expect(await list.json()).toEqual({ bookings: [booking] });
  });

  test('the admin changes guest and dates of a booking', async ({ createRoom, createBooking, adminBookingClient }) => {
    const room = await createRoom();
    const booking = await createBooking(room.roomid);
    const changes = buildBooking(room.roomid, { bookingid: booking.bookingid });

    const response = await adminBookingClient.update(booking.bookingid, changes);

    expect(response.status()).toBe(200);
    await expect(response).toMatchSchema(schemas.bookingResponse);
    expect(await response.json()).toEqual({ bookingid: booking.bookingid, booking: changes });
    expect(await (await adminBookingClient.get(booking.bookingid)).json()).toEqual(changes);
  });

  test('the admin deletes a booking: gone, a second delete finds nothing', async ({ createRoom, createBooking, adminBookingClient }) => {
    const room = await createRoom();
    const booking = await createBooking(room.roomid);

    expect((await adminBookingClient.delete(booking.bookingid)).status()).toBe(202);
    expect((await adminBookingClient.get(booking.bookingid)).status()).toBe(404);
    expect((await adminBookingClient.delete(booking.bookingid)).status()).toBe(404);
  });

  test('a booking with email and phone posts a message to the admin inbox', async ({ createRoom, createBooking, adminRequest, deleteMessagesFrom }) => {
    const room = await createRoom();
    const booking = await createBooking(room.roomid, buildContact());
    const guestName = `${booking.firstname} ${booking.lastname}`;
    deleteMessagesFrom(guestName);

    // Email and phone go into the message only; the stored booking doesn't keep them.
    expect(booking).not.toHaveProperty('email');
    expect(booking).not.toHaveProperty('phone');
    await expect
      .poll(async () => (await (await adminRequest.get('/api/message')).json()).messages)
      .toContainEqual(expect.objectContaining({ name: guestName, subject: 'You have a new booking!' }));
  });
});

test.describe('Bookings API: guest details', () => {
  const { firstname, lastname } = NAME_LENGTH;
  /** @type {{ title: string, overrides: Partial<import('../../src/data/bookings.js').BookingData> }[]} */
  const acceptedValues = [
    { title: `first name of ${firstname.min} characters`, overrides: { firstname: 'a'.repeat(firstname.min) } },
    { title: `first name of ${firstname.max} characters`, overrides: { firstname: 'a'.repeat(firstname.max) } },
    { title: `last name of ${lastname.min} characters`, overrides: { lastname: 'b'.repeat(lastname.min) } },
    { title: `last name of ${lastname.max} characters`, overrides: { lastname: 'b'.repeat(lastname.max) } },
    { title: `phone of ${PHONE_LENGTH.min} digits`, overrides: { ...buildContact(), phone: '1'.repeat(PHONE_LENGTH.min) } },
    { title: `phone of ${PHONE_LENGTH.max} digits`, overrides: { ...buildContact(), phone: '1'.repeat(PHONE_LENGTH.max) } },
  ];
  for (const { title, overrides } of acceptedValues) {
    test(`accepts a ${title}`, async ({ createRoom, createBooking, deleteMessagesFrom }) => {
      const room = await createRoom();

      const booking = await createBooking(room.roomid, overrides);

      deleteMessagesFrom(`${booking.firstname} ${booking.lastname}`);
      // createBooking already checked the 201; names must be stored exactly as sent.
      const { email, phone, ...storedFields } = overrides;
      expect(booking).toMatchObject(storedFields);
    });
  }

  // `undefined` drops the field from the JSON body, i.e. "field missing".
  const rejectedValues = [
    { title: 'first name too short', overrides: { firstname: 'a'.repeat(firstname.min - 1) }, message: 'size must be between 3 and 18' },
    { title: 'first name too long', overrides: { firstname: 'a'.repeat(firstname.max + 1) }, message: 'size must be between 3 and 18' },
    { title: 'empty first name', overrides: { firstname: '' }, message: 'Firstname should not be blank' },
    { title: 'last name too short', overrides: { lastname: 'b'.repeat(lastname.min - 1) }, message: 'size must be between 3 and 30' },
    { title: 'last name too long', overrides: { lastname: 'b'.repeat(lastname.max + 1) }, message: 'size must be between 3 and 30' },
    { title: 'missing last name', overrides: { lastname: undefined }, message: 'Lastname should not be blank' },
    { title: 'room id 0', overrides: { roomid: 0 }, message: 'must be greater than or equal to 1' },
    { title: 'invalid email', overrides: { ...buildContact(), email: 'not-an-email' }, message: 'must be a well-formed email address' },
    { title: 'phone too short', overrides: { ...buildContact(), phone: '1'.repeat(PHONE_LENGTH.min - 1) }, message: 'size must be between 11 and 21' },
    { title: 'phone too long', overrides: { ...buildContact(), phone: '1'.repeat(PHONE_LENGTH.max + 1) }, message: 'size must be between 11 and 21' },
  ];
  for (const { title, overrides, message } of rejectedValues) {
    test(`rejects ${title} with 400`, async ({ createRoom, bookingClient, adminBookingClient }) => {
      const room = await createRoom();

      const response = await bookingClient.create({ ...buildBooking(room.roomid), ...overrides });

      expect(response.status()).toBe(400);
      await expect(response).toMatchSchema(schemas.validationError);
      expect((await response.json()).fieldErrors).toContain(message);
      expect(await (await adminBookingClient.listForRoom(room.roomid)).json()).toEqual({ bookings: [] });
    });
  }
});

test.describe('Bookings API: access and unknown ids', () => {
  test('without a token, a booking can be neither read, changed nor deleted', async ({ createRoom, createBooking, bookingClient, adminBookingClient }) => {
    const room = await createRoom();
    const booking = await createBooking(room.roomid);

    expect((await bookingClient.get(booking.bookingid)).status()).toBe(403);
    expect((await bookingClient.update(booking.bookingid, buildBooking(room.roomid, { bookingid: booking.bookingid }))).status()).toBe(403);
    expect((await bookingClient.delete(booking.bookingid)).status()).toBe(403);
    expect(await (await adminBookingClient.get(booking.bookingid)).json()).toEqual(booking);
  });

  test('read, update and delete of an unknown booking give 404', async ({ createRoom, adminBookingClient }) => {
    const room = await createRoom();

    expect((await adminBookingClient.get(NO_SUCH_BOOKING_ID)).status()).toBe(404);
    expect((await adminBookingClient.update(NO_SUCH_BOOKING_ID, buildBooking(room.roomid))).status()).toBe(404);
    expect((await adminBookingClient.delete(NO_SUCH_BOOKING_ID)).status()).toBe(404);
  });

  test('the public summary shows only dates, no guest data', async ({ createRoom, createBooking, bookingClient }) => {
    const room = await createRoom();
    const booking = await createBooking(room.roomid);

    const response = await bookingClient.summaryForRoom(room.roomid);

    expect(response.status()).toBe(200);
    await expect(response).toMatchSchema(schemas.bookingSummary);
    expect(await response.json()).toEqual({ bookings: [{ bookingDates: booking.bookingdates }] });
  });
});

test.describe('Bookings API: known issues', () => {
  // Found while exploring (Dec 2026): BookingDB builds "... WHERE roomid = " + roomid as plain SQL.
  // The summary needs no token, so anyone can read the dates of every booking in every room.
  test('the public summary is not open to SQL injection', async ({ createRoom, createBooking, bookingClient }) => {
    test.fail(true, 'Known issue: roomid is concatenated into SQL; "<id> OR 1=1" returns all bookings');
    const room = await createRoom();
    await createBooking(room.roomid);

    const response = await bookingClient.summaryForRoom(`${room.roomid} OR 1=1`);

    const bookings = response.status() === 200 ? (await response.json()).bookings : [];
    expect(bookings.length).toBeLessThanOrEqual(1);
  });

  // Found while testing (Dec 2026): rooms and bookings live in separate services, and deleting a
  // room doesn't touch its bookings. Either outcome would be fine: room delete refused, or bookings gone.
  test('deleting a room does not leave its bookings behind', async ({ createRoom, createBooking, adminRoomClient, adminBookingClient }) => {
    test.fail(true, 'Known issue: bookings of a deleted room stay in the booking service');
    const room = await createRoom();
    await createBooking(room.roomid);

    const deleted = await adminRoomClient.delete(room.roomid);

    if (deleted.status() === 202) {
      expect(await (await adminBookingClient.listForRoom(room.roomid)).json()).toEqual({ bookings: [] });
    }
  });
});
