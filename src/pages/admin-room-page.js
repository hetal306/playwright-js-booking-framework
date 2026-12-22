// @ts-check
import { fillDateField } from './date-field.js';

/** @typedef {import('@playwright/test').Page} Page */
/** @typedef {import('../data/bookings.js').BookingDates} BookingDates */

/**
 * /admin/room/{id}: details of one room ("Edit" turns them into a form, "Update" saves) and,
 * below, the room's bookings with a pencil (edit in place) and a bin (delete) per row.
 */
export class AdminRoomPage {
  /** @param {Page} page */
  constructor(page) {
    this.page = page;
    this.editButton = page.getByRole('button', { name: 'Edit' });
    this.updateButton = page.getByRole('button', { name: 'Update' });
    this.priceField = page.locator('#roomPrice');
    this.priceText = page.getByText(/^Room price:/);
    // Cells: first name, last name, price (nights × room price, without the guest's fees),
    // deposit paid, check-in, check-out.
    this.bookings = page.locator('.detail');
  }

  /** @param {string} lastname */
  booking(lastname) {
    return this.bookings.filter({ has: this.page.getByText(lastname, { exact: true }) });
  }

  /**
   * @param {string} lastname the booking to change
   * @param {{ firstname: string, lastname: string, bookingdates: BookingDates }} changes
   */
  async editBooking(lastname, changes) {
    await this.booking(lastname).locator('.bookingEdit').click();
    const editRow = this.bookings.filter({ has: this.page.locator('input[name="firstname"]') });
    await editRow.locator('input[name="firstname"]').fill(changes.firstname);
    await editRow.locator('input[name="lastname"]').fill(changes.lastname);
    // The two date pickers have neither name nor label: third and fourth input of the row.
    await fillDateField(editRow.locator('input').nth(2), changes.bookingdates.checkin);
    await fillDateField(editRow.locator('input').nth(3), changes.bookingdates.checkout);
    await editRow.locator('.confirmBookingEdit').click();
  }

  /** @param {string} lastname */
  async deleteBooking(lastname) {
    await this.booking(lastname).locator('.bookingDelete').click();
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
