import { expect, it } from 'vitest';
import { createJsonSchema } from './json-schema.ts';

it('requires only the identity fields, and allows unknown ones', () => {
  const schema = createJsonSchema();
  expect(schema.required).toEqual(['name', 'version', 'displayName', 'description']);
  expect(schema.additionalProperties).not.toBe(false);
});

it('tells editors that a job needs one schedule and one thing to run', () => {
  expect(createJsonSchema()).toHaveProperty('properties.crons.items.allOf', [
    { oneOf: [{ required: ['every'] }, { required: ['cron_expr'] }] },
    { oneOf: [{ required: ['script'] }, { required: ['command'] }] },
  ]);
});
