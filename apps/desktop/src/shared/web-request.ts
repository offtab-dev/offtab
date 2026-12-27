import { z } from 'zod';

const headersSchema = z.array(z.tuple([z.string(), z.string()]));
const bodySchema = z.instanceof(Uint8Array<ArrayBuffer>);

export const webRequestSchema = z.object({
  url: z.url(),
  method: z.string(),
  headers: headersSchema,
  body: bodySchema,
});

export const webAnswerSchema = z.object({
  status: z.number(),
  statusText: z.string(),
  headers: headersSchema,
  body: bodySchema,
});

export type WebRequest = z.infer<typeof webRequestSchema>;
export type WebAnswer = z.infer<typeof webAnswerSchema>;
