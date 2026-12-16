// @ts-check

/** @typedef {import('@playwright/test').APIRequestContext} APIRequestContext */
/** @typedef {import('@playwright/test').APIResponse} APIResponse */

/**
 * The auth service behind /api/auth. Login sets the token as a `token` cookie
 * (no response body); the other services read that cookie and ask auth to validate it.
 */
export class AuthClient {
  /** @param {APIRequestContext} request */
  constructor(request) {
    this.request = request;
  }

  /**
   * @param {object} credentials
   * @returns {Promise<APIResponse>}
   */
  login(credentials) {
    return this.request.post('/api/auth/login', { data: credentials });
  }

  /**
   * @param {string} token
   * @returns {Promise<APIResponse>}
   */
  validate(token) {
    return this.request.post('/api/auth/validate', { data: { token } });
  }

  /**
   * @param {string} token
   * @returns {Promise<APIResponse>}
   */
  logout(token) {
    return this.request.post('/api/auth/logout', { data: { token } });
  }

  /**
   * Logs in and returns the token from the Set-Cookie header.
   * @param {{ username: string, password: string }} credentials
   * @returns {Promise<string>}
   */
  async loginForToken(credentials) {
    const response = await this.login(credentials);
    if (response.status() !== 200) {
      throw new Error(`Login as "${credentials.username}" failed with HTTP ${response.status()}`);
    }
    const token = tokenFrom(response);
    if (!token) {
      throw new Error('Login returned 200 but no token cookie');
    }
    return token;
  }
}

/**
 * @param {APIResponse} response
 * @returns {string | undefined}
 */
export function tokenFrom(response) {
  const setCookie = response.headersArray().find((h) => h.name.toLowerCase() === 'set-cookie');
  return setCookie?.value.match(/(?:^|;\s*)token=([^;]+)/)?.[1];
}
