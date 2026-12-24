import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from './fixtures';

const MANIFEST = {
  name: 'hello',
  version: '1.0.0',
  displayName: 'Hello',
  description: 'Says hello.',
  ui: { entry: 'ui/index.js', pages: [{ route: '/', label: 'Home' }] },
  setup: { onUpdate: 'echo updating' },
};

test('edits to app.json show up, and a new version runs onUpdate once', async ({
  home,
  window,
}) => {
  const folder = join(home.dir, 'offtab-apps', 'hello');
  await mkdir(folder);
  const save = (text: string) => writeFile(join(folder, 'app.json'), text);
  await save(JSON.stringify(MANIFEST));
  await window.getByRole('switch', { name: 'Enable Hello' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  const sidebar = window.getByRole('navigation', { name: 'Main' });
  await expect(sidebar.getByRole('link', { name: 'Hello' })).toBeVisible();

  const renamed = { ...MANIFEST, displayName: 'Greetings' };
  await save(JSON.stringify(renamed));
  const row = sidebar.getByRole('link', { name: 'Greetings' });
  await expect(row).toBeVisible();

  await save('{ broken');
  await window.getByRole('main').getByRole('button', { name: 'Greetings' }).click();
  const problem = window.getByRole('dialog', { name: 'Greetings has a problem' });
  await expect(problem).toBeVisible();
  await problem.getByRole('button', { name: 'Close' }).click();
  await expect(row).toBeVisible();

  await save(JSON.stringify({ ...renamed, version: '1.1.0' }));
  const log = join(home.dir, '.offtab', 'logs', 'apps', 'hello.log');
  await expect.poll(() => readFile(log, 'utf8').catch(() => '')).toContain('onUpdate: ok');
  await expect(window.getByRole('switch', { name: 'Enable Greetings' })).toBeEnabled();
  await save(JSON.stringify({ ...renamed, version: '1.1.0', description: 'Later.' }));
  await expect(window.getByRole('main')).toContainText('Later.');
  expect((await readFile(log, 'utf8')).match(/onUpdate: ok/g)).toHaveLength(1);
});
