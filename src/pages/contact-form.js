// @ts-check

/** @typedef {import('@playwright/test').Page} Page */
/** @typedef {import('../data/messages.js').ContactMessage} ContactMessage */

/** The contact form at the bottom of the home page (#contact). */
export class ContactForm {
  /** @param {Page} page */
  constructor(page) {
    this.page = page;
    this.section = page.locator('#contact');
    // Test ids instead of labels: the "Message" label points to id "message", but the
    // textarea's id is "description", so it has no accessible name.
    this.nameField = this.section.getByTestId('ContactName');
    this.emailField = this.section.getByTestId('ContactEmail');
    this.phoneField = this.section.getByTestId('ContactPhone');
    this.subjectField = this.section.getByTestId('ContactSubject');
    this.messageField = this.section.getByTestId('ContactDescription');
    this.submitButton = this.section.getByRole('button', { name: 'Submit' });
    // The message service's validation messages, one paragraph each.
    this.errorMessages = this.section.locator('.alert-danger');
  }

  async open() {
    await this.page.goto('/#contact');
  }

  /** @param {ContactMessage} message */
  async send(message) {
    await this.nameField.fill(message.name);
    await this.emailField.fill(message.email);
    await this.phoneField.fill(message.phone);
    await this.subjectField.fill(message.subject);
    await this.messageField.fill(message.description);
    await this.submitButton.click();
  }

  /**
   * After sending, the form is replaced by "Thanks for getting in touch <name>! We'll get back to
   * you about <subject> as soon as possible."
   * @param {ContactMessage} message
   */
  thanks(message) {
    return this.section.getByText(`Thanks for getting in touch ${message.name}!`);
  }
}
