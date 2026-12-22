// @ts-check
import { Calendar } from './calendar.js';

/** @typedef {import('@playwright/test').Page} Page */

/** /admin/report: every booking of every room in a month calendar, as "Firstname Lastname - Room: <name>". */
export class AdminReportPage {
  /** @param {Page} page */
  constructor(page) {
    this.page = page;
    this.calendar = new Calendar(page.locator('body'));
  }

  async open() {
    await this.page.goto('/admin/report');
  }
}
