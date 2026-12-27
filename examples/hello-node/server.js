import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { getDataDir, isFromOfftab, notify, setBadge } from 'offtab';

const UNAUTHORISED = 401;
const NOT_FOUND = 404;

// Offtab keeps this folder when the app is updated.
const FILE = join(getDataDir(), 'count.txt');

let count = existsSync(FILE) ? Number(readFileSync(FILE, 'utf8')) : 0;

/** Shows the count in the sidebar, and in a notification. */
const tellOfftab = async () => {
  try {
    await setBadge(count);
    await notify({ title: 'Hello', body: `Hellos so far: ${count}` });
  } catch (error) {
    // Such as when you run this in a terminal, without Offtab.
    process.stderr.write(`${error.message}\n`);
  }
};

const sayHello = async () => {
  count += 1;
  writeFileSync(FILE, String(count));
  await tellOfftab();
};

const server = createServer(async (request, response) => {
  if (request.url === '/health') return response.end('ok');
  // The page sends no body. A request with a body would need it checked here too.
  if (!isFromOfftab(request)) return response.writeHead(UNAUTHORISED).end();
  if (request.url !== '/api/hellos') return response.writeHead(NOT_FOUND).end();
  if (request.method === 'POST') await sayHello();
  response.setHeader('Content-Type', 'application/json');
  response.end(JSON.stringify({ count }));
});
server.listen(Number(process.env.PORT), '127.0.0.1');
