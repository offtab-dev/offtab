import { createServer } from 'node:http';
import * as offtab from 'offtab';
import { checkForever } from './lib/check-forever.js';
import { createPullRequestCheck } from './lib/pull-request-check.js';

const UNAUTHORISED = 401;
const NOT_FOUND = 404;

const { check, getResults } = createPullRequestCheck(offtab);
const checkNow = checkForever(check);

const ROUTES = new Map([
  ['GET /api/pull-requests', getResults],
  // For after a setting changes.
  ['POST /api/check', checkNow],
]);

const server = createServer((request, response) => {
  if (request.url === '/health') return response.end('ok');
  // The page sends no body. A request with a body would need it checked here too.
  if (!offtab.isFromOfftab(request)) return response.writeHead(UNAUTHORISED).end();
  const route = ROUTES.get(`${request.method} ${request.url}`);
  if (!route) return response.writeHead(NOT_FOUND).end();
  response.setHeader('Content-Type', 'application/json');
  response.end(JSON.stringify(route() ?? null));
});
server.listen(Number(process.env.PORT), '127.0.0.1');
