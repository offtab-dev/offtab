import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import type { Page } from '@playwright/test';
import { build } from 'vite';
import { expect, test } from './fixtures';
import { openDetails, sidebarLink } from './links';
import { clickLastPopup, popupTitles, recordPopups } from './matchday';
import { APP_DIR } from './test-home';
import type { TestHome } from './test-home';

const SOURCE = join(APP_DIR, '../../examples/matchday');
const NOT_COPIED = ['node_modules', 'ui'];

/** The demo match, because the other source needs the internet. */
const DEMO = { source: 'demo' };

const configFile = (home: TestHome): string =>
  join(home.dir, '.offtab', 'data', 'matchday', 'config.json');

const turnOnMatchday = async (home: TestHome, window: Page, config: object = DEMO) => {
  await mkdir(dirname(configFile(home)), { recursive: true });
  await writeFile(configFile(home), JSON.stringify(config));
  const folder = join(home.dir, 'offtab-apps', 'matchday');
  await cp(SOURCE, folder, {
    recursive: true,
    filter: (path) => !NOT_COPIED.includes(basename(path)),
  });
  // Built here with its own config, so the test never uses an old build.
  await build({ root: SOURCE, logLevel: 'silent', build: { outDir: join(folder, 'ui') } });
  await window.getByRole('switch', { name: 'Enable Matchday' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  const running = window.getByRole('listitem').getByTitle('Backend running');
  await expect(running).toBeVisible({ timeout: 15_000 });
};

test("matchday's alerts open its page, and its backend only answers Offtab", async ({
  app,
  home,
  window,
}) => {
  await recordPopups(app);
  await turnOnMatchday(home, window);
  // The demo kicks off a minute after it starts.
  await expect.poll(() => popupTitles(app)).toEqual(['Matchday: Starting soon']);
  await clickLastPopup(app);

  const main = window.getByRole('main');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Matchday');
  const card = main.getByRole('region', { name: 'Your team' });
  await expect(card).toContainText(
    /Next match - [A-Z][a-z]+ \d+(st|nd|rd|th) [A-Z][a-z]+ - \d\d:\d\d/,
  );
  await expect(card.getByText('vs', { exact: true })).toBeVisible();
  await expect(main.getByRole('region', { name: 'Still to play' })).toContainText('Liverpool');
  await main.getByRole('tab', { name: 'Scores' }).press('ArrowRight');
  await expect(main.getByRole('tab', { name: 'Fixtures' })).toBeFocused();
  await expect(main.getByRole('tabpanel')).toContainText('GW 15');

  const log = await readFile(join(home.dir, '.offtab', 'logs', 'apps', 'matchday.log'), 'utf8');
  const [, port = ''] = /ready on port (\d+)/.exec(log) ?? [];
  const url = `http://127.0.0.1:${port}`;
  expect((await fetch(`${url}/health`)).status).toBe(200);
  expect((await fetch(`${url}/api/teams`)).status).toBe(401);
});

/** Answers the page in place of the backend, until it's called again. */
const answerWith = (window: Page, score: readonly [number, number], minute: number) =>
  window.evaluate(
    ({ home, away, clock }) => {
      const goals = [{ side: 'home', scorer: 'Beto', isOwnGoal: false }].slice(0, home);
      const assists = [{ side: 'home', player: 'Branthwaite' }].slice(0, home);
      const match = {
        id: 1,
        gameweek: 15,
        kickOff: '2026-12-27T15:00:00Z',
        status: 'live',
        minute: clock,
        home: { id: 11, name: 'Everton', shortName: 'EVE', score: home },
        away: { id: 14, name: 'Liverpool', shortName: 'LIV', score: away },
        goals,
        assists,
      };
      globalThis.fetch = (input) => {
        const url = input instanceof Request ? input.url : input.toString();
        const isStatus = url.endsWith('/status');
        return Promise.resolve(
          Response.json(isStatus ? { source: 'demo', gameweek: 15 } : [match]),
        );
      };
    },
    { home: score[0], away: score[1], clock: minute },
  );

test("matchday's page follows a live match without reloading", async ({ home, window }) => {
  await turnOnMatchday(home, window);
  await window.clock.install();
  await answerWith(window, [0, 0], 9);
  await sidebarLink(window, 'Matchday').click();
  const card = window.getByRole('region', { name: 'Your team' });
  await expect(card).toContainText('LIVE 9′');
  await expect(card).toContainText('0 – 0');
  await expect(card).toHaveCSS('border-color', 'rgb(245, 158, 11)');

  await answerWith(window, [1, 0], 11);
  await window.clock.runFor(30_000);
  await expect(card).toContainText('1 – 0');
  await expect(card).toContainText('Beto');
  const live = window.getByRole('region', { name: 'Live' });
  await expect(live).toContainText('11′');

  await live.getByRole('button', { name: 'Everton' }).click();
  await expect(live).toContainText('Branthwaite');
  await live.getByRole('button', { name: 'Everton' }).click();
  await expect(live).not.toContainText('Branthwaite');
});

test("matchday's settings change what it follows straight away", async ({ app, home, window }) => {
  await recordPopups(app);
  await turnOnMatchday(home, window, { source: 'demo', team: 1 });
  await openDetails(window, 'Matchday');
  await window.getByRole('link', { name: "Open Matchday's settings" }).click();
  const main = window.getByRole('main');
  const team = main.getByLabel('Team');
  await expect(team.locator('option')).toHaveText(['Choose a team', 'Everton', 'Liverpool']);
  expect(await popupTitles(app)).toEqual([]);

  await team.selectOption('Liverpool');
  await expect.poll(() => popupTitles(app)).toEqual(['Matchday: Starting soon']);
  await expect(team.locator('option')).toHaveText(['Everton', 'Liverpool']);

  await main.getByLabel('Minutes before kick-off').fill('15');
  await main.getByRole('switch', { name: 'Goals' }).click();
  await main.getByRole('switch', { name: 'Starting soon' }).click();
  await expect(main.getByLabel('Minutes before kick-off')).toBeDisabled();
  const readConfig = async () =>
    JSON.parse(await readFile(configFile(home), 'utf8')) as Record<string, unknown>;
  await expect
    .poll(readConfig)
    .toMatchObject({ team: 14, minutesBefore: 15, goals: false, startingSoon: false });

  await sidebarLink(window, 'Matches').click();
  await expect(main.getByRole('region', { name: 'Your team' })).toContainText('Liverpool');
});
