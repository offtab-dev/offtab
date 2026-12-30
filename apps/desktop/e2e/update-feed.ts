import { createReadStream, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { basename, join } from 'node:path';

/** The one in `old-version.yml`. */
const PORT = 47_811;

/** Serves the files of a release, as GitHub does. Call the result to stop. */
export const serveRelease = async (folder: string): Promise<() => void> => {
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost');
    const file = join(folder, basename(pathname));
    if (existsSync(file)) createReadStream(file).pipe(response);
    else response.writeHead(404).end();
  });
  await new Promise<void>((resolve) => server.listen(PORT, '127.0.0.1', resolve));
  return () => {
    server.closeAllConnections();
    server.close();
  };
};
