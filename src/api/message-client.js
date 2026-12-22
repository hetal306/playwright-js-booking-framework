// @ts-check

/** @typedef {import('@playwright/test').APIRequestContext} APIRequestContext */
/** @typedef {import('../data/messages.js').ContactMessage} ContactMessage */
/** @typedef {{ id: number, name: string, subject: string, read: boolean }} MessageSummary */

/**
 * /api/message: what the contact form sends. Creating and listing need no token (the list shows
 * name, subject and whether the admin has read it); deleting needs the admin token.
 */
export class MessageClient {
  /** @param {APIRequestContext} request */
  constructor(request) {
    this.request = request;
  }

  /** @param {ContactMessage} message */
  create(message) {
    return this.request.post('/api/message', { data: message });
  }

  list() {
    return this.request.get('/api/message');
  }

  /** @param {number} id */
  delete(id) {
    return this.request.delete(`/api/message/${id}`);
  }

  /** @returns {Promise<MessageSummary[]>} */
  async listMessages() {
    const response = await this.list();
    if (response.status() !== 200) throw new Error(`GET /api/message returned ${response.status()}`);
    return (await response.json()).messages;
  }
}
