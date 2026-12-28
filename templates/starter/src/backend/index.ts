import { createServer } from 'node:http';
import type { RequestListener } from 'node:http';
import { isFromOfftab } from 'offtab';

const UNAUTHORISED = 401;
const NOT_FOUND = 404;

let count = 0;

const answer: RequestListener = (request, response) => {
  if (request.url === '/health') {
    response.end('ok');
    return;
  }
  // The page sends no body. A request with a body needs it checked here too.
  if (!isFromOfftab(request)) {
    response.writeHead(UNAUTHORISED).end();
    return;
  }
  if (request.url !== '/api/hello') {
    response.writeHead(NOT_FOUND).end();
    return;
  }
  count += 1;
  response.setHeader('Content-Type', 'application/json');
  response.end(JSON.stringify({ message: `Hellos so far: ${String(count)}` }));
};

createServer(answer).listen(Number(process.env.PORT), '127.0.0.1');
