// @ts-check

/** @typedef {import('@playwright/test').Page} Page */

/** /admin before login. A successful login goes to /admin/rooms and sets the `token` cookie. */
export class AdminLoginPage {
  /** @param {Page} page */
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Login' });
    this.usernameField = page.getByLabel('Username', { exact: true });
    this.passwordField = page.getByLabel('Password', { exact: true });
    this.loginButton = page.getByRole('button', { name: 'Login' });
    // Not getByRole('alert'): Next.js keeps an empty route announcer with role "alert" on every page.
    this.errorMessage = page.locator('.alert-danger');
  }

  async open() {
    await this.page.goto('/admin');
  }

  /** @param {{ username: string, password: string }} credentials */
  async login({ username, password }) {
    await this.usernameField.fill(username);
    await this.passwordField.fill(password);
    await this.loginButton.click();
  }
}
