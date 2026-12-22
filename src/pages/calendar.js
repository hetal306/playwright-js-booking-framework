// @ts-check
import { expect } from '@playwright/test';

/** @typedef {import('@playwright/test').Locator} Locator */

/**
 * The month calendar (react-big-calendar) on the reservation page and the admin report.
 * It opens on the current month; "Next" moves one month forward.
 */
export class Calendar {
  /** @param {Locator} root the element that contains the calendar */
  constructor(root) {
    this.monthLabel = root.locator('.rbc-toolbar-label');
    this.nextButton = root.getByRole('button', { name: 'Next' });
    this.events = root.locator('.rbc-event');
  }

  /** @param {string} isoDate yyyy-MM-dd; the calendar is moved to the month of this day */
  async showMonthOf(isoDate) {
    const target = new Date(`${isoDate.slice(0, 7)}-01T00:00:00Z`);
    const shown = new Date(`1 ${await this.monthLabel.innerText()} UTC`);
    const monthsAhead = (target.getUTCFullYear() - shown.getUTCFullYear()) * 12
      + (target.getUTCMonth() - shown.getUTCMonth());
    for (let i = 0; i < monthsAhead; i++) {
      await this.nextButton.click();
    }
    await expect(this.monthLabel).toHaveText(monthLabel(target));
  }

  /**
   * A stay that crosses a week row is drawn as one bar per row: this is the first bar.
   * @param {string} title e.g. "Unavailable" or "Firstname Lastname - Room: 101"
   */
  event(title) {
    return this.events.filter({ hasText: title }).first();
  }
}

/** @param {Date} date @returns {string} e.g. "January 2027", as the calendar's toolbar shows it */
function monthLabel(date) {
  return date.toLocaleString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}
