import { cp, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { sidebarLink } from './links';
import { popupTitles, recordPopups } from './matchday';
import { APP_DIR } from './test-home';
import type { TestHome } from './test-home';
import { waitForBackend } from './wait-for-backend';
import { startWeatherSite } from './weather-site';

const SOURCE = join(APP_DIR, '../../examples/umbrella');
/** Offtab builds the pages, and nothing needs to be installed. */
const NOT_COPIED = [join(SOURCE, 'node_modules'), join(SOURCE, 'ui')];

const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;
/** The next hour to start that's 30 to 90 minutes away, so it can't start during the test. */
const RAIN_STARTS_AT = Math.floor((Date.now() + 90 * MINUTE_MS) / HOUR_MS) * HOUR_MS;
const RAIN_TIME = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London',
  hour: '2-digit',
  minute: '2-digit',
}).format(RAIN_STARTS_AT);

let site: Awaited<ReturnType<typeof startWeatherSite>>;

test.beforeEach(async () => {
  site = await startWeatherSite(RAIN_STARTS_AT);
});

test.afterEach(() => {
  site.stop();
});

const replaceIn = async (file: string, from: RegExp, to: string): Promise<void> => {
  const text = await readFile(file, 'utf8');
  expect(text).toMatch(from);
  await writeFile(file, text.replace(from, to));
};

/** The copy asks the local site, so nothing goes to Open-Meteo. */
const turnOnUmbrella = async (home: TestHome, window: Page): Promise<void> => {
  const folder = join(home.dir, 'offtab-apps', 'umbrella');
  await cp(SOURCE, folder, { recursive: true, filter: (path) => !NOT_COPIED.includes(path) });
  await replaceIn(join(folder, 'lib/forecast.js'), /https:\/\/api\.open-meteo\.com/, site.url);
  const search = join(folder, 'src/ui/find-towns.ts');
  await replaceIn(search, /https:\/\/geocoding-api\.open-meteo\.com/, site.url);
  await replaceIn(join(folder, 'app.json'), /"geocoding-api\.open-meteo\.com"/, '"127.0.0.1"');
  await window.getByRole('switch', { name: 'Enable Umbrella' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await waitForBackend(window, 'umbrella');
};

test('umbrella asks nothing without a town, and only answers Offtab', async ({ home, window }) => {
  await turnOnUmbrella(home, window);
  await sidebarLink(window, 'Umbrella').click();
  await expect(window.getByRole('main')).toContainText('Where are you?');
  expect(site.requested).toEqual([]);

  const log = await readFile(join(home.dir, '.offtab', 'logs', 'apps', 'umbrella.log'), 'utf8');
  expect(log).not.toContain("Couldn't check");
  const [, port = ''] = /ready on port (\d+)/.exec(log) ?? [];
  const url = `http://127.0.0.1:${port}`;
  expect((await fetch(`${url}/health`)).status).toBe(200);
  expect((await fetch(`${url}/api/forecast`)).status).toBe(401);
  expect((await fetch(`${url}/api/check`, { method: 'POST' })).status).toBe(401);
});

test('umbrella finds a town, and says once when it will rain', async ({ app, home, window }) => {
  await recordPopups(app);
  await turnOnUmbrella(home, window);
  await sidebarLink(window, 'Umbrella').click();
  const main = window.getByRole('main');
  await main.getByRole('button', { name: 'Choose a town' }).click();
  await expect(main).toContainText('None yet');
  const search = main.getByLabel('Town', { exact: true });
  await search.fill('Liverpool');
  await search.press('Enter');
  const towns = main.getByRole('list', { name: 'Towns found' });
  await expect(towns.getByRole('listitem')).toHaveText([
    'Liverpool, England, United Kingdom',
    'Liverpool, New York, United States',
  ]);
  await towns.getByRole('button', { name: 'Liverpool, England' }).click();
  await expect(towns).toBeHidden();
  await expect(search).toBeHidden();
  await expect(main).toContainText('Liverpool, England, United Kingdom');

  await main.getByRole('button', { name: 'Back' }).click();
  const title = `Rain from about ${RAIN_TIME}`;
  await expect(main.getByRole('heading', { name: title })).toBeVisible();
  const hours = main.getByRole('list', { name: 'Chance of rain by hour' });
  await expect(hours.getByRole('listitem')).toHaveCount(12);
  await expect(hours.getByRole('listitem').filter({ hasText: '0.4 mm' })).toHaveCount(3);
  await expect(main.getByRole('link', { name: 'Open-Meteo.com' })).toBeVisible();
  await expect(sidebarLink(window, 'Umbrella')).toContainText(RAIN_TIME);
  const alerts = [`Umbrella: ${title}`];
  await expect.poll(() => popupTitles(app)).toEqual(alerts);

  // Each change makes it check again.
  site.stop();
  await main.getByRole('button', { name: 'Settings' }).click();
  await main.getByLabel('How early').selectOption('3 hours before');
  await main.getByRole('button', { name: 'Back' }).click();
  await expect(main.getByRole('status')).toContainText("Couldn't reach Open-Meteo.");
  await expect(main.getByRole('status')).toContainText('This forecast is from');
  await expect(main.getByRole('heading', { name: title })).toBeVisible();
  expect(await popupTitles(app)).toEqual(alerts);

  await main.getByRole('button', { name: 'Settings' }).click();
  await main.getByRole('button', { name: 'Clear town' }).click();
  await expect(search).toBeFocused();
  await expect(main).toContainText('None yet');
  await expect(sidebarLink(window, 'Umbrella')).not.toContainText(RAIN_TIME);
  await main.getByRole('button', { name: 'Back' }).click();
  await expect(main).toContainText('Where are you?');
});
