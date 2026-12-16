// @ts-check

/** @typedef {import('@playwright/test').APIRequestContext} APIRequestContext */
/** @typedef {import('@playwright/test').APIResponse} APIResponse */

/**
 * The room service behind /api/room. Reading is public; create, update and delete need the
 * admin token cookie, so build this client on `adminRequest` for those.
 * Status codes: create 201, update 202, delete 202 (not 200/204).
 */
export class RoomClient {
  /** @param {APIRequestContext} request */
  constructor(request) {
    this.request = request;
  }

  /** @returns {Promise<APIResponse>} */
  list() {
    return this.request.get('/api/room');
  }

  /**
   * @param {number} roomId
   * @returns {Promise<APIResponse>}
   */
  get(roomId) {
    return this.request.get(`/api/room/${roomId}`);
  }

  /**
   * @param {object} room
   * @returns {Promise<APIResponse>}
   */
  create(room) {
    return this.request.post('/api/room', { data: room });
  }

  /**
   * @param {number} roomId
   * @param {object} room
   * @returns {Promise<APIResponse>}
   */
  update(roomId, room) {
    return this.request.put(`/api/room/${roomId}`, { data: room });
  }

  /**
   * @param {number} roomId
   * @returns {Promise<APIResponse>}
   */
  delete(roomId) {
    return this.request.delete(`/api/room/${roomId}`);
  }

  /**
   * @returns {Promise<import('../data/rooms.js').Room[]>}
   */
  async listRooms() {
    const response = await this.list();
    if (response.status() !== 200) {
      throw new Error(`GET /api/room failed with HTTP ${response.status()}`);
    }
    return (await response.json()).rooms;
  }
}
