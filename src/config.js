// @ts-check

export const LOCAL_URL = 'http://localhost:3003';
export const PUBLIC_URL = 'https://automationintesting.online';

/** Local Docker copy unless BASE_URL says otherwise (see compose.yaml). */
export const baseURL = process.env.BASE_URL ?? LOCAL_URL;

/**
 * The demo admin account published in the Restful Booker Platform README.
 * Overridable for a copy of the app with other accounts.
 * @type {{ username: string, password: string }}
 */
export const adminCredentials = {
  username: process.env.RBP_ADMIN_USERNAME ?? 'admin',
  password: process.env.RBP_ADMIN_PASSWORD ?? 'password',
};
