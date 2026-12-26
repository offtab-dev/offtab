import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import type { IncomingMessage, RequestListener } from 'node:http';
import { buffer } from 'node:stream/consumers';

/** A backend that refuses requests Offtab didn't sign, checked as `docs/backends.md` says. */
const { PORT, OFFTAB_SECRET = '' } = process.env;
const MAX_AGE_SECONDS = 60;

const isSigned = ({ method = '', url = '', headers }: IncomingMessage, body: Buffer): boolean => {
  const [timestamp = '', signature = ''] = String(headers['x-offtab-proxy']).split(':');
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!(age <= MAX_AGE_SECONDS)) return false;
  const bodyHash = createHash('sha256').update(body).digest('hex');
  const message = `${timestamp}:${method}:${url}:${bodyHash}`;
  const expected = Buffer.from(createHmac('sha256', OFFTAB_SECRET).update(message).digest('hex'));
  const actual = Buffer.from(signature);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
};

const answer: RequestListener = (request, response) => {
  const reply = async (): Promise<void> => {
    const body = await buffer(request);
    if (request.url === '/health') return void response.end();
    if (!isSigned(request, body)) return void response.writeHead(401).end();
    if (request.url === '/api/crash') process.exit(1);
    // Never ends, so a page only sees it if it's passed on as it arrives.
    if (request.url === '/api/live') return void response.write('first');
    response.end(`${String(request.method)} ${String(request.url)} ${body.toString()}`);
  };
  void reply();
};

createServer(answer).listen(Number(PORT), '127.0.0.1');
