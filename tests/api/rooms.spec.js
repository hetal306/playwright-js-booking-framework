// @ts-check
import { test, expect } from '../../src/fixtures.js';
import { buildRoom, ROOM_TYPES, ROOM_PRICE, NO_SUCH_ROOM_ID } from '../../src/data/rooms.js';
import { schemas } from '../../src/schemas.js';

test.describe('Rooms API: create, read, update, delete', () => {
  test('creates a room and returns it with a new id', async ({ adminRoomClient, createdRoomIds }) => {
    const data = buildRoom();

    const response = await adminRoomClient.create(data);

    expect(response.status()).toBe(201);
    const room = await response.json();
    createdRoomIds.push(room.roomid);
    await expect(response).toMatchSchema(schemas.room);
    expect(room).toEqual({ ...data, roomid: expect.any(Number) });
  });

  test('a created room can be read by id and appears in the public list', async ({ createRoom, roomClient }) => {
    const room = await createRoom();

    const response = await roomClient.get(room.roomid);
    expect(response.status()).toBe(200);
    await expect(response).toMatchSchema(schemas.room);
    expect(await response.json()).toEqual(room);

    const list = await roomClient.list();
    await expect(list).toMatchSchema(schemas.roomList);
    expect((await list.json()).rooms).toContainEqual(room);
  });

  test('updates every field of a room', async ({ createRoom, adminRoomClient, roomClient }) => {
    const room = await createRoom();
    const changes = buildRoom();

    const response = await adminRoomClient.update(room.roomid, changes);

    expect(response.status()).toBe(202);
    await expect(response).toMatchSchema(schemas.room);
    expect(await response.json()).toEqual({ ...changes, roomid: room.roomid });
    expect(await (await roomClient.get(room.roomid)).json()).toEqual({ ...changes, roomid: room.roomid });
  });

  test('deletes a room: gone from the list, a second delete finds nothing', async ({ createRoom, adminRoomClient, roomClient }) => {
    const room = await createRoom();

    expect((await adminRoomClient.delete(room.roomid)).status()).toBe(202);
    expect(await roomClient.listRooms()).not.toContainEqual(expect.objectContaining({ roomid: room.roomid }));
    expect((await adminRoomClient.delete(room.roomid)).status()).toBe(404);
  });
});

test.describe('Rooms API: valid values', () => {
  for (const type of ROOM_TYPES) {
    test(`accepts room type ${type}`, async ({ createRoom }) => {
      const room = await createRoom({ type });

      expect(room.type).toBe(type);
    });
  }

  for (const roomPrice of [ROOM_PRICE.min, ROOM_PRICE.max]) {
    test(`accepts the boundary price ${roomPrice}`, async ({ createRoom }) => {
      const room = await createRoom({ roomPrice });

      expect(room.roomPrice).toBe(roomPrice);
    });
  }
});

test.describe('Rooms API: invalid values are rejected with 400', () => {
  // `undefined` drops the field from the JSON body, i.e. "field missing".
  const invalidRooms = [
    { title: 'price 0 (below minimum)', overrides: { roomPrice: 0 }, message: 'must be greater than or equal to 1' },
    { title: 'negative price', overrides: { roomPrice: -1 }, message: 'must be greater than or equal to 1' },
    { title: 'price 1000 (above maximum)', overrides: { roomPrice: 1000 }, message: 'must be less than or equal to 999' },
    { title: 'unknown type', overrides: { type: 'Penthouse' }, message: 'Type can only contain the room options Single, Double, Twin, Family or Suite' },
    { title: 'type in lower case', overrides: { type: 'single' }, message: 'Type can only contain the room options Single, Double, Twin, Family or Suite' },
    { title: 'missing type', overrides: { type: undefined }, message: 'Type must be set' },
    { title: 'empty room name', overrides: { roomName: '' }, message: 'Room name must be set' },
    { title: 'missing room name', overrides: { roomName: undefined }, message: 'Room name must be set' },
  ];

  for (const { title, overrides, message } of invalidRooms) {
    test(title, async ({ adminRoomClient, roomClient }) => {
      const data = { ...buildRoom(), ...overrides };

      const response = await adminRoomClient.create(data);

      expect(response.status()).toBe(400);
      await expect(response).toMatchSchema(schemas.validationError);
      expect((await response.json()).fieldErrors).toContain(message);
      expect(await roomClient.listRooms()).not.toContainEqual(expect.objectContaining({ description: data.description }));
    });
  }
});

test.describe('Rooms API: access and unknown ids', () => {
  test('without a token, create and update are refused and nothing changes', async ({ createRoom, roomClient }) => {
    const newRoom = buildRoom();
    expect((await roomClient.create(newRoom)).status()).toBe(403);
    expect(await roomClient.listRooms()).not.toContainEqual(expect.objectContaining({ roomName: newRoom.roomName }));

    const room = await createRoom();
    expect((await roomClient.update(room.roomid, buildRoom())).status()).toBe(403);
    expect(await (await roomClient.get(room.roomid)).json()).toEqual(room);
  });

  test('update and delete of an unknown room give 404', async ({ adminRoomClient }) => {
    expect((await adminRoomClient.update(NO_SUCH_ROOM_ID, buildRoom())).status()).toBe(404);
    expect((await adminRoomClient.delete(NO_SUCH_ROOM_ID)).status()).toBe(404);
  });
});

test.describe('Rooms API: known issues', () => {
  // Found while exploring (Dec 2026): the room service answers 500 for any id it doesn't know,
  // including a room that was just deleted.
  test('reading an unknown room gives 404', async ({ roomClient }) => {
    test.fail(true, 'Known issue: GET /api/room/{unknown id} answers 500');

    expect((await roomClient.get(NO_SUCH_ROOM_ID)).status()).toBe(404);
  });

  // Found while exploring (Dec 2026): room names are not unique, so two rooms "101" can exist
  // and the admin can't tell them apart.
  test('a second room with the same name is rejected', async ({ createRoom, adminRoomClient, createdRoomIds }) => {
    test.fail(true, 'Known issue: duplicate room names are accepted (201)');
    const room = await createRoom();

    const response = await adminRoomClient.create(buildRoom({ roomName: room.roomName }));
    if (response.status() === 201) {
      createdRoomIds.push((await response.json()).roomid);
    }

    expect([400, 409]).toContain(response.status());
  });

  // Found while exploring (Dec 2026): `features` is optional, and a room sent without it comes
  // back with a list holding one null, which the website would have to render as a feature.
  test('a room created without features matches the room schema', async ({ adminRoomClient, createdRoomIds }) => {
    test.fail(true, 'Known issue: a room without features is returned with "features": [null]');

    const response = await adminRoomClient.create(buildRoom({ features: undefined }));
    expect(response.status()).toBe(201);
    createdRoomIds.push((await response.json()).roomid);

    await expect(response).toMatchSchema(schemas.room);
  });
});
