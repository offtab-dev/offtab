import { createServer } from 'node:http';
import type { RequestListener } from 'node:http';
import { buffer } from 'node:stream/consumers';
import { isFromOfftab } from 'offtab';

/** A backend that refuses requests Offtab didn't sign. */
const answer: RequestListener = (request, response) => {
  const reply = async (): Promise<void> => {
    const body = await buffer(request);
    if (request.url === '/health') return void response.end();
    if (!isFromOfftab(request, body)) return void response.writeHead(401).end();
    if (request.url === '/api/crash') process.exit(1);
    if (request.url === '/api/print') process.stdout.write(`${body.toString()}\n`);
    // Never ends, so a page only sees it if it's passed on as it arrives.
    if (request.url === '/api/live') return void response.write('first');
    response.end(`${String(request.method)} ${String(request.url)} ${body.toString()}`);
  };
  void reply();
};

createServer(answer).listen(Number(process.env.PORT), '127.0.0.1');
