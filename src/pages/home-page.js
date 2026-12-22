// @ts-check
import { fillDateField } from './date-field.js';

/** @typedef {import('@playwright/test').Page} Page */
/** @typedef {import('../data/bookings.js').BookingDates} BookingDates */

/** The public home page: date form ("Check Availability") and room cards with "Book now". */
export class HomePage {
  /** @param {Page} page */
  constructor(page) {
    this.page = page;
    // The "Check In" / "Check Out" labels are not linked to their inputs (no id), so the
    // date fields have no accessible name: they can only be found by position.
    const dateFields = page.locator('#booking input');
    this.checkinField = dateFields.nth(0);
    this.checkoutField = dateFields.nth(1);
    this.rooms = page.locator('#rooms');
  }

  async open() {
    await this.page.goto('/');
  }

  /**
   * Types the stay into the date pickers. The "Book now" links take the dates over at once,
   * without "Check Availability".
   * @param {BookingDates} stay
   */
  async chooseDates(stay) {
    await fillDateField(this.checkinField, stay.checkin);
    await fillDateField(this.checkoutField, stay.checkout);
  }

  /**
   * Room cards show the room type as heading, not the room's name, so a card is found by its link.
   * Only the first three rooms get a card (the website slices the room list).
   * @param {number} roomid
   */
  bookNowLink(roomid) {
    return this.rooms.locator(`a[href^="/reservation/${roomid}?"]`);
  }
}
