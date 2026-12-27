import { createServer } from 'node:http';
import * as offtab from 'offtab';
import { createTimerService } from './lib/timer-service.js';
import { choose, pause, reset, skip, start } from './lib/timer.js';

const UNAUTHORISED = 401;
const NOT_FOUND = 404;
const FAILED = 500;

const ROUTES = new Map([
  ['GET /api/timer', (timer) => timer],
  ['POST /api/timer/start', start],
  ['POST /api/timer/pause', pause],
  ['POST /api/timer/reset', reset],
  ['POST /api/timer/skip', skip],
  ['POST /api/timer/focus', choose('focus')],
  ['POST /api/timer/shortBreak', choose('shortBreak')],
  ['POST /api/timer/longBreak', choose('longBreak')],
]);

const { act, wake } = createTimerService(offtab);
void wake();

const answer = async (action) => {
  try {
    return { status: 200, body: await act(action) };
  } catch (error) {
    process.stderr.write(`Couldn't change the timer: ${error.message}\n`);
    return { status: FAILED, body: { message: error.message } };
  }
};

const server = createServer(async (request, response) => {
  if (request.url === '/health') return response.end('ok');
  // The page sends no body. A request with a body would need it checked here too.
  if (!offtab.isFromOfftab(request)) return response.writeHead(UNAUTHORISED).end();
  const action = ROUTES.get(`${request.method} ${request.url}`);
  if (!action) return response.writeHead(NOT_FOUND).end();
  const { status, body } = await answer(action);
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(body));
});
server.listen(Number(process.env.PORT), '127.0.0.1');
