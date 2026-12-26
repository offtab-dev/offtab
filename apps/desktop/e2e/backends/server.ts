import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';

/** A backend that writes down how it was started, and starts a helper that never ends. */
const { PORT, OFFTAB_APP_NAME, OFFTAB_DATA_DIR = '.', OFFTAB_SECRET = '' } = process.env;
const FOREVER = 'setInterval(() => {}, 1000)';

const write = (file: string, value: unknown): void => {
  writeFileSync(join(OFFTAB_DATA_DIR, file), JSON.stringify(value));
};

const helper = spawn(process.execPath, ['-e', FOREVER], { stdio: 'ignore' });
const server = createServer((_request, response) => {
  response.end('ok');
});

server.listen(Number(PORT), '127.0.0.1', () => {
  process.stdout.write(`${OFFTAB_APP_NAME ?? 'unknown'} is listening\n`);
  write('started.json', {
    pids: [process.pid, helper.pid],
    folder: process.cwd(),
    secretLength: OFFTAB_SECRET.length,
  });
});

process.on('SIGTERM', () => {
  write('stopped.json', true);
  process.exit();
});
