import { createServer } from 'node:http';
import * as offtab from 'offtab';
import { checkForever } from './lib/check-forever.js';
import { createRainCheck } from './lib/rain-check.js';

const UNAUTHORISED = 401;
const NOT_FOUND = 404;

const { check, getResults } = createRainCheck(offtab);
const checkNow = checkForever(check);

/** Checks now, for after a setting changes. */
const checkAndGetResults = async () => {
  await checkNow();
  return getResults();
};

const ROUTES = new Map([
  ['GET /api/forecast', getResults],
  ['POST /api/check', checkAndGetResults],
]);

const server = createServer(async (request, response) => {
  if (request.url === '/health') return response.end('ok');
  // The page sends no body. A request with a body would need it checked here too.
  if (!offtab.isFromOfftab(request)) return response.writeHead(UNAUTHORISED).end();
  const route = ROUTES.get(`${request.method} ${request.url}`);
  if (!route) return response.writeHead(NOT_FOUND).end();
  const results = await route();
  response.setHeader('Content-Type', 'application/json');
  response.end(JSON.stringify(results));
});
server.listen(Number(process.env.PORT), '127.0.0.1');
