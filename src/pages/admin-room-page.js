// @ts-check

/** @typedef {import('@playwright/test').Page} Page */

/** /admin/room/{id}: details of one room; "Edit" turns them into a form, "Update" saves. */
export class AdminRoomPage {
  /** @param {Page} page */
  constructor(page) {
    this.page = page;
    this.editButton = page.getByRole('button', { name: 'Edit' });
    this.updateButton = page.getByRole('button', { name: 'Update' });
    this.priceField = page.locator('#roomPrice');
    this.priceText = page.getByText(/^Room price:/);
  }

  /** @param {number} roomid */
  async open(roomid) {
    await this.page.goto(`/admin/room/${roomid}`);
  }

  /** @param {number} roomPrice */
  async changePrice(roomPrice) {
    await this.editButton.click();
    await this.priceField.fill(String(roomPrice));
    await this.updateButton.click();
  }
}
