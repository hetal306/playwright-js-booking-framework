// @ts-check

/** @typedef {import('@playwright/test').Page} Page */

/** /admin/message: the inbox (name and subject per row); a click opens the message in a dialog. */
export class AdminMessagesPage {
  /** @param {Page} page */
  constructor(page) {
    this.page = page;
    this.messageDialog = page.getByRole('dialog');
  }

  async open() {
    await this.page.goto('/admin/message');
  }

  /** @param {string} senderName */
  message(senderName) {
    return this.page.locator('[id^="message"]').filter({ has: this.page.getByText(senderName, { exact: true }) });
  }

  /** Opening a message also marks it as read. @param {string} senderName */
  async openMessage(senderName) {
    await this.message(senderName).getByText(senderName, { exact: true }).click();
  }
}
