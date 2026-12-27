import { createServer } from 'node:http';
import { getAppConfig, isFromOfftab } from 'offtab';
import { createApi } from './lib/api.js';
import { createSourcePicker } from './lib/source-picker.js';

const UNAUTHORISED = 401;

const api = createApi({ pickSource: createSourcePicker({ getAppConfig }) });

const server = createServer(async (request, response) => {
  if (request.url === '/health') return response.end('ok');
  // The page sends no body. A request with a body would need it checked here too.
  if (!isFromOfftab(request)) return response.writeHead(UNAUTHORISED).end();
  const { status, body } = await api(request.url);
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(body));
});
server.listen(Number(process.env.PORT), '127.0.0.1');
