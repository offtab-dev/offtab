import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { buffer } from 'node:stream/consumers';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { openDetails, sidebarLink } from './links';
import type { TestHome } from './test-home';

/** Every byte, to show that nothing treats a body as text. */
const BYTES = Array.from({ length: 256 }, (_, index) => index);

const MANIFEST = {
  name: 'hello',
  version: '1.0.0',
  displayName: 'Hello',
  description: 'Calls a site.',
  permissions: { network: ['127.0.0.1'] },
  ui: { entry: 'ui/index.js', pages: [{ route: '/', label: 'Hello' }] },
};

let site: Server;
let port: number;
let requested: string[];

const echo = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
  const { method, headers } = request;
  response.setHeader('x-seen', `${String(method)} ${String(headers['x-team'])}`);
  response.setHeader('x-cookie', String(headers.cookie));
  response.setHeader('set-cookie', 'session=1');
  response.writeHead(201).end(await buffer(request));
};

/** Any other path, such as `/slow`, never gets an answer. */
const answer = (request: IncomingMessage, response: ServerResponse): void => {
  const { url } = request;
  if (url === '/echo') void echo(request, response);
  if (url === '/empty') response.writeHead(204).end();
  if (url === '/private') {
    response.writeHead(401, { 'www-authenticate': 'Basic realm="Test"' }).end('Sign in');
  }
  if (url === '/away') {
    response.writeHead(302, { location: `http://localhost:${String(port)}/echo` }).end();
  }
};

test.beforeEach(async () => {
  requested = [];
  site = createServer((request, response) => {
    requested.push(request.url ?? '');
    answer(request, response);
  });
  await new Promise<void>((resolve) => site.listen(0, '127.0.0.1', resolve));
  ({ port } = site.address() as AddressInfo);
});

test.afterEach(() => {
  site.closeAllConnections();
  site.close();
});

const openApp = async (home: TestHome, window: Page): Promise<void> => {
  const folder = join(home.dir, 'offtab-apps', 'hello');
  await mkdir(join(folder, 'ui'), { recursive: true });
  await copyFile(join(import.meta.dirname, 'apps/calls-sites.js'), join(folder, 'ui/index.js'));
  await writeFile(join(folder, 'app.json'), JSON.stringify(MANIFEST));
  await window.getByRole('switch', { name: 'Enable Hello' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await sidebarLink(window, 'Hello').click();
  await expect(window.getByRole('main')).toHaveText('Ready');
};

/** The SDK's `fetch` takes the same arguments as the usual one. */
interface TestNetwork {
  readonly fetch: typeof fetch;
}

interface Call {
  readonly path: string;
  readonly host?: string;
  readonly bytes?: readonly number[];
  readonly timeoutMs?: number;
}

const callSite = (window: Page, { path, host = '127.0.0.1', bytes, timeoutMs }: Call) =>
  window.evaluate(
    async ([url, content, timeout]) => {
      const { testNetwork } = globalThis as unknown as { testNetwork: TestNetwork };
      const response = await testNetwork.fetch(url, {
        headers: { 'X-Team': 'Everton' },
        ...(content && { method: 'POST', body: new Uint8Array(content) }),
        ...(timeout !== undefined && { signal: AbortSignal.timeout(timeout) }),
      });
      return {
        status: response.status,
        seen: response.headers.get('x-seen'),
        cookie: response.headers.get('x-cookie'),
        body: [...new Uint8Array(await response.arrayBuffer())],
      };
    },
    [`http://${host}:${String(port)}${path}`, bytes, timeoutMs] as const,
  );

test('a page can call the hosts in its permission, and no others', async ({ home, window }) => {
  await openApp(home, window);
  const posted = { status: 201, seen: 'POST Everton', cookie: 'undefined', body: BYTES };
  expect(await callSite(window, { path: '/echo', bytes: BYTES })).toEqual(posted);
  expect(await callSite(window, { path: '/echo', bytes: BYTES })).toEqual(posted);
  expect(await callSite(window, { path: '/empty' })).toMatchObject({ status: 204, body: [] });
  expect(await callSite(window, { path: '/private' })).toMatchObject({ status: 401 });
  await expect(callSite(window, { path: '/slow', timeoutMs: 200 })).rejects.toThrow('timed out');

  requested = [];
  const refusal = 'PERMISSION_DENIED: Add "localhost" to "network"';
  await expect(callSite(window, { path: '/echo', host: 'localhost' })).rejects.toThrow(refusal);
  expect(requested).toEqual([]);
  await expect(callSite(window, { path: '/away' })).rejects.toThrow(refusal);
  expect(requested).toEqual(['/away']);
});

test("the browser's own fetch can't reach a site, and the user can turn off the SDK's", async ({
  home,
  window,
}) => {
  await openApp(home, window);
  const direct = window.evaluate((url) => fetch(url), `http://127.0.0.1:${String(port)}/echo`);
  await expect(direct).rejects.toThrow('Failed to fetch');
  expect(requested).toEqual([]);

  await openDetails(window, 'Hello');
  const permission = window.getByRole('switch', { name: 'Connect to the internet' });
  await permission.click();
  await expect(permission).not.toBeChecked();
  await expect(callSite(window, { path: '/echo' })).rejects.toThrow('turned off this app');
  expect(requested).toEqual([]);
});
