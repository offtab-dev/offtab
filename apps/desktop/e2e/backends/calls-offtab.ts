import { once } from 'node:events';
import { createServer } from 'node:http';
import { connect } from 'node:net';
import { createInterface } from 'node:readline';
import { getOfftabInfo } from 'offtab';

/**
 * A backend that calls the method in a request's path, and passes the reply on. `/api/client` uses
 * the Node client instead.
 */
const { OFFTAB_SOCKET = '', OFFTAB_TOKEN, PORT } = process.env;

const callOfftab = async (method: string): Promise<string> => {
  const socket = connect(OFFTAB_SOCKET);
  const reply = once(createInterface({ input: socket }), 'line');
  socket.write(`${JSON.stringify({ version: 1, id: 1, token: OFFTAB_TOKEN, method })}\n`);
  const [line] = (await reply) as [string];
  socket.destroy();
  return line;
};

const answer = async (url: string): Promise<string> => {
  if (url === '/health') return 'ok';
  if (url === '/api/client') return JSON.stringify(await getOfftabInfo());
  return callOfftab(url.slice('/api/'.length));
};

createServer((request, response) => {
  const respond = async (): Promise<void> => {
    response.end(await answer(String(request.url)));
  };
  void respond();
}).listen(Number(PORT), '127.0.0.1');
