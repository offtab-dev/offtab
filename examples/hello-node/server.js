import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { isFromOfftab } from 'offtab';

const UNAUTHORISED = 401;
const NOT_FOUND = 404;

// Offtab keeps this folder when the app is updated.
const FILE = join(process.env.OFFTAB_DATA_DIR, 'count.txt');

let count = existsSync(FILE) ? Number(readFileSync(FILE, 'utf8')) : 0;

const sayHello = () => {
  count += 1;
  writeFileSync(FILE, String(count));
};

const server = createServer((request, response) => {
  if (request.url === '/health') return response.end('ok');
  // The page sends no body. A request with a body would need it checked here too.
  if (!isFromOfftab(request)) return response.writeHead(UNAUTHORISED).end();
  if (request.url !== '/api/hellos') return response.writeHead(NOT_FOUND).end();
  if (request.method === 'POST') sayHello();
  response.setHeader('Content-Type', 'application/json');
  response.end(JSON.stringify({ count }));
});
server.listen(Number(process.env.PORT), '127.0.0.1');
