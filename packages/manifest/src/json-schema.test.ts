import { expect, it } from 'vitest';
import { createJsonSchema } from './json-schema.ts';

it('requires only the identity fields, and allows unknown ones', () => {
  const schema = createJsonSchema();
  expect(schema.required).toEqual(['name', 'version', 'displayName', 'description']);
  expect(schema.additionalProperties).not.toBe(false);
});
