import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import * as offtab from 'offtab';
import { checkForever } from './check-forever.ts';
import { createNewsCheck } from './news-check.ts';
import type { Results } from './news-check.ts';

const UNAUTHORISED = 401;
const NOT_FOUND = 404;

const { check, getResults } = createNewsCheck(offtab);
const checkNow = checkForever(check);

/** Checks now, for after a setting changes. */
const checkAndGetResults = async (): Promise<Results> => {
  await checkNow();
  return getResults();
};

const ROUTES = new Map<string, () => Results | Promise<Results>>([
  ['GET /api/stories', getResults],
  ['POST /api/check', checkAndGetResults],
]);

const answer = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
  if (request.url === '/health') {
    response.end('ok');
    return;
  }
  // The page sends no body. A request with a body would need it checked here too.
  if (!offtab.isFromOfftab(request)) {
    response.writeHead(UNAUTHORISED).end();
    return;
  }
  const route = ROUTES.get(`${request.method ?? ''} ${request.url ?? ''}`);
  if (!route) {
    response.writeHead(NOT_FOUND).end();
    return;
  }
  const results = await route();
  response.setHeader('Content-Type', 'application/json');
  response.end(JSON.stringify(results));
};

const server = createServer((request, response) => void answer(request, response));
server.listen(Number(process.env.PORT), '127.0.0.1');
