import { readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { join } from 'node:path';

/** Says what it can see in the folders that hold credentials. Hooks can run it too, with a label. */
const { PORT } = process.env;
const label = process.argv[2] ?? 'backend';

const look = (folder: string): string => {
  try {
    return readdirSync(join(homedir(), folder)).join();
  } catch (error) {
    return (error as NodeJS.ErrnoException).code ?? 'failed';
  }
};

for (const folder of ['.gnupg', '.offtab/secrets', '.ssh']) {
  process.stdout.write(`${label} sees ${folder}: [${look(folder)}]\n`);
}

if (PORT !== undefined) {
  createServer((_request, response) => {
    response.end('ok');
  }).listen(Number(PORT), '127.0.0.1');
}
