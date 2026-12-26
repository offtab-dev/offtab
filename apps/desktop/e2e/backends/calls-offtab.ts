import { once } from 'node:events';
import { createServer } from 'node:http';
import { connect } from 'node:net';
import { createInterface } from 'node:readline';

/** A backend that calls the method in a request's path, and passes the reply on. */
const { OFFTAB_SOCKET = '', OFFTAB_TOKEN, PORT } = process.env;

const callOfftab = async (method: string): Promise<string> => {
  const socket = connect(OFFTAB_SOCKET);
  const reply = once(createInterface({ input: socket }), 'line');
  socket.write(`${JSON.stringify({ version: 1, id: 1, token: OFFTAB_TOKEN, method })}\n`);
  const [line] = (await reply) as [string];
  socket.destroy();
  return line;
};

createServer((request, response) => {
  const answer = async (): Promise<void> => {
    const isHealthCheck = request.url === '/health';
    response.end(
      isHealthCheck ? 'ok' : await callOfftab(String(request.url).slice('/api/'.length)),
    );
  };
  void answer();
}).listen(Number(PORT), '127.0.0.1');
