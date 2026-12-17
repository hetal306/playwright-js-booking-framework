// @ts-check
import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import room from '../schemas/room.schema.json' with { type: 'json' };
import roomList from '../schemas/room-list.schema.json' with { type: 'json' };
import booking from '../schemas/booking.schema.json' with { type: 'json' };
import bookingResponse from '../schemas/booking-response.schema.json' with { type: 'json' };
import bookingList from '../schemas/booking-list.schema.json' with { type: 'json' };
import bookingSummary from '../schemas/booking-summary.schema.json' with { type: 'json' };
import validationError from '../schemas/validation-error.schema.json' with { type: 'json' };

/** @typedef {{ $id: string, title: string }} JsonSchema */

/** The response schemas of the RBP API, one per response shape. */
export const schemas = { room, roomList, booking, bookingResponse, bookingList, bookingSummary, validationError };

// allErrors: report every problem in a body, not just the first.
// verbose: keep the offending value on each error, so a failure can show it.
const ajv = new Ajv2020({ allErrors: true, verbose: true });
// ajv-formats is CommonJS: under Node's ES modules its default import is the whole module.
addFormats.default(ajv, ['date']);
ajv.addSchema(Object.values(schemas));

const MAX_SHOWN = 10;

/**
 * @param {JsonSchema} schema one of `schemas`
 * @param {unknown} data a parsed response body
 * @returns {string[]} one line per problem ("/rooms/3/features/0 must be string, got null"); empty if valid
 */
export function schemaProblems(schema, data) {
  const validate = ajv.getSchema(schema.$id);
  if (!validate) throw new Error(`Schema ${schema.$id} is not registered in src/schemas.js`);
  if (validate(data)) return [];

  const lines = (validate.errors ?? []).map((error) => {
    const where = error.instancePath || '(root)';
    switch (error.keyword) {
      case 'additionalProperties':
        return `${where} has unexpected property "${error.params.additionalProperty}"`;
      case 'required':
        return `${where} ${error.message}`;
      case 'enum':
        return `${where} must be one of ${error.params.allowedValues.join(', ')}, got ${preview(error.data)}`;
      default:
        return `${where} ${error.message}, got ${preview(error.data)}`;
    }
  });
  return lines.length > MAX_SHOWN
    ? [...lines.slice(0, MAX_SHOWN), `... and ${lines.length - MAX_SHOWN} more`]
    : lines;
}

/** @param {unknown} value */
function preview(value) {
  const text = JSON.stringify(value) ?? String(value);
  return text.length > 60 ? `${text.slice(0, 57)}...` : text;
}
