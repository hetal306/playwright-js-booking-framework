// @ts-check
import { schemaProblems } from './schemas.js';

/** @typedef {import('@playwright/test').APIResponse} APIResponse */
/** @typedef {import('@playwright/test').ExpectMatcherState} ExpectMatcherState */
/** @typedef {import('@playwright/test').MatcherReturnType} MatcherReturnType */
/** @typedef {import('./schemas.js').JsonSchema} JsonSchema */

export const schemaMatchers = {
  /**
   * `await expect(response).toMatchSchema(schemas.room)`: the response body is JSON that fits the schema.
   * Takes the response, not the parsed body: Playwright types custom matchers only for values that
   * aren't `any`, and `response.json()` is `any`.
   * @this {ExpectMatcherState}
   * @param {APIResponse} response
   * @param {JsonSchema} schema
   * @returns {Promise<MatcherReturnType>}
   */
  async toMatchSchema(response, schema) {
    const hint = this.utils.matcherHint('toMatchSchema', 'response', schema.$id, { isNot: this.isNot });
    const source = `${response.status()} ${response.url()}`;

    /** @type {unknown} */
    let body;
    try {
      body = await response.json();
    } catch {
      const text = await response.text();
      return {
        pass: false,
        name: 'toMatchSchema',
        message: () => `${hint}\n\nBody of ${source} is not JSON: ${this.utils.printReceived(text.slice(0, 200))}`,
      };
    }

    const problems = schemaProblems(schema, body);
    const pass = problems.length === 0;
    return {
      pass,
      name: 'toMatchSchema',
      expected: schema.$id,
      actual: body,
      message: () => pass
        ? `${hint}\n\nBody of ${source} matches "${schema.title}", expected it not to.`
        : `${hint}\n\nBody of ${source} does not match "${schema.title}":\n  ${problems.join('\n  ')}`,
    };
  },
};
