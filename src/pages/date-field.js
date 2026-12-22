// @ts-check

/** @typedef {import('@playwright/test').Locator} Locator */

/**
 * Types a date into one of the site's date pickers (react-datepicker), which expect dd/MM/yyyy.
 * @param {Locator} field
 * @param {string} isoDate yyyy-MM-dd
 */
export async function fillDateField(field, isoDate) {
  const [year, month, day] = isoDate.split('-');
  await field.fill(`${day}/${month}/${year}`);
  // Closes the calendar popup, which would otherwise cover the next field.
  await field.press('Escape');
}
