import { z } from 'zod';
import { manifestSchema } from './manifest-schema.ts';

/** The JSON Schema that editors use to complete and check `app.json`. */
export const createJsonSchema = () => ({
  ...z.toJSONSchema(manifestSchema, { io: 'input' }),
  title: 'Offtab app manifest',
});
