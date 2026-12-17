// @ts-check

/** @typedef {import('@playwright/test').Page} Page */
/** @typedef {import('../data/rooms.js').RoomType} RoomType */

/**
 * What the admin enters in the "create room" row. The row has no description or image field:
 * the website stores a placeholder description for rooms created here.
 * @typedef {object} AdminRoomInput
 * @property {string} roomName
 * @property {RoomType} type
 * @property {boolean} accessible
 * @property {number} roomPrice
 * @property {string[]} features e.g. ['WiFi', 'Views']
 */

/** /admin/rooms: the room list and, below it, a row to create a room. */
export class AdminRoomsPage {
  /** @param {Page} page */
  constructor(page) {
    this.page = page;
    this.rooms = page.getByTestId('roomlisting');
    // The create row's inputs have ids but no labels.
    this.roomNameField = page.locator('#roomName');
    this.typeSelect = page.locator('#type');
    this.accessibleSelect = page.locator('#accessible');
    this.priceField = page.locator('#roomPrice');
    this.createButton = page.getByRole('button', { name: 'Create' });
    this.errorMessages = page.locator('.alert-danger');
    this.logoutButton = page.getByRole('button', { name: 'Logout' });
  }

  async open() {
    await this.page.goto('/admin/rooms');
  }

  /**
   * A row is found by its room name in the first column.
   * @param {string} roomName
   */
  room(roomName) {
    return this.rooms.filter({ has: this.page.getByText(roomName, { exact: true }) });
  }

  /** @param {AdminRoomInput} room */
  async addRoom(room) {
    await this.roomNameField.fill(room.roomName);
    await this.typeSelect.selectOption(room.type);
    await this.accessibleSelect.selectOption(String(room.accessible));
    await this.priceField.fill(String(room.roomPrice));
    for (const feature of room.features) {
      await this.page.getByRole('checkbox', { name: feature, exact: true }).check();
    }
    await this.createButton.click();
  }

  /** @param {string} roomName */
  async deleteRoom(roomName) {
    await this.room(roomName).locator('.roomDelete').click();
  }
}
