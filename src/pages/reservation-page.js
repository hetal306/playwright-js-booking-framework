// @ts-check
import { Calendar } from './calendar.js';

/** @typedef {import('@playwright/test').Page} Page */
/** @typedef {import('../data/bookings.js').BookingDates} BookingDates */
/** @typedef {import('../data/bookings.js').Guest} Guest */

/**
 * /reservation/{roomid}?checkin=...&checkout=...: room details, availability calendar, price
 * summary and the booking form. "Reserve Now" first opens the form, a second click sends it.
 */
export class ReservationPage {
  /** @param {Page} page */
  constructor(page) {
    this.page = page;
    this.bookingPanel = page.locator('.booking-card');
    // Booked days show as "Unavailable" (from the public /api/report/room/{id}), the guest's own
    // dates as "Selected".
    this.calendar = new Calendar(this.bookingPanel);
    // "£120" and "per night" are two spans side by side.
    this.nightlyPrice = this.bookingPanel.getByText('per night', { exact: true }).locator('..').locator('span').first();
    this.reserveButton = this.bookingPanel.getByRole('button', { name: 'Reserve Now' });
    this.firstnameField = this.bookingPanel.getByRole('textbox', { name: 'Firstname' });
    this.lastnameField = this.bookingPanel.getByRole('textbox', { name: 'Lastname' });
    this.emailField = this.bookingPanel.getByRole('textbox', { name: 'Email' });
    this.phoneField = this.bookingPanel.getByRole('textbox', { name: 'Phone' });
    // The summary is the heading's parent (the panel's outer card body contains it too).
    // Each row is a pair of spans: item and amount.
    this.priceSummaryCells = this.bookingPanel
      .getByRole('heading', { name: 'Price Summary' })
      .locator('..')
      .locator('.d-flex > span');
    // The page shows the booking service's validation messages as a list in an alert.
    this.errorMessages = this.bookingPanel.getByRole('alert').getByRole('listitem');
    this.confirmationHeading = this.bookingPanel.getByRole('heading', { name: 'Booking Confirmed' });
  }

  /**
   * @param {number} roomid
   * @param {BookingDates} stay
   */
  async open(roomid, stay) {
    await this.page.goto(`/reservation/${roomid}?checkin=${stay.checkin}&checkout=${stay.checkout}`);
  }

  /** @param {Guest} guest */
  async reserve(guest) {
    await this.reserveButton.click();
    await this.firstnameField.fill(guest.firstname);
    await this.lastnameField.fill(guest.lastname);
    await this.emailField.fill(guest.email);
    await this.phoneField.fill(guest.phone);
    await this.reserveButton.click();
  }

  async reserveWithEmptyForm() {
    await this.reserveButton.click();
    await this.firstnameField.waitFor();
    await this.reserveButton.click();
  }

  /** @param {BookingDates} stay the confirmation shows the dates as "yyyy-MM-dd - yyyy-MM-dd" */
  confirmedDates(stay) {
    return this.bookingPanel.getByText(`${stay.checkin} - ${stay.checkout}`);
  }
}
