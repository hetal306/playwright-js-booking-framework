// @ts-check

/** @typedef {import('@playwright/test').APIRequestContext} APIRequestContext */
/** @typedef {import('@playwright/test').APIResponse} APIResponse */

/**
 * The booking service behind /api/booking. Creating a booking needs no token (guests book on the
 * website); reading, listing, updating and deleting need the admin token cookie.
 * Status codes: create 201 `{ bookingid, booking }`, update 200 `{ bookingid, booking }`,
 * delete 202, overlapping or invalid dates 409.
 */
export class BookingClient {
  /** @param {APIRequestContext} request */
  constructor(request) {
    this.request = request;
  }

  /**
   * @param {object} booking
   * @returns {Promise<APIResponse>}
   */
  create(booking) {
    return this.request.post('/api/booking', { data: booking });
  }

  /**
   * @param {number} bookingId
   * @returns {Promise<APIResponse>}
   */
  get(bookingId) {
    return this.request.get(`/api/booking/${bookingId}`);
  }

  /**
   * @param {number | string} roomId a string lets a test send any value, e.g. for the SQL injection check
   * @returns {Promise<APIResponse>}
   */
  listForRoom(roomId) {
    return this.request.get('/api/booking', { params: { roomid: String(roomId) } });
  }

  /**
   * Public: only the dates of each booking, no guest data.
   * @param {number | string} roomId
   * @returns {Promise<APIResponse>}
   */
  summaryForRoom(roomId) {
    return this.request.get('/api/booking/summary', { params: { roomid: String(roomId) } });
  }

  /**
   * The service checks date conflicts with the `bookingid` from the BODY, not the URL: without it,
   * a booking conflicts with its own dates (409). Send it in the body.
   * @param {number} bookingId
   * @param {object} booking
   * @returns {Promise<APIResponse>}
   */
  update(bookingId, booking) {
    return this.request.put(`/api/booking/${bookingId}`, { data: booking });
  }

  /**
   * @param {number} bookingId
   * @returns {Promise<APIResponse>}
   */
  delete(bookingId) {
    return this.request.delete(`/api/booking/${bookingId}`);
  }
}
