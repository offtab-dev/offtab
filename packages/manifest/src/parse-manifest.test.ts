import { describe, expect, it } from 'vitest';
import { parseManifest } from './parse-manifest.ts';

const MINIMAL = {
  name: 'rain-check',
  version: '0.1.0',
  displayName: 'Rain check',
  description: 'Tells you when rain is due.',
};
const JOB = { name: 'check', every: 180, script: 'jobs/check.js:run' };
const PAGE = { route: '/', label: 'Home' };

const parse = (fields: object) => parseManifest(JSON.stringify({ ...MINIMAL, ...fields }));
const problemsOf = (fields: object): readonly string[] => {
  const result = parse(fields);
  return result.ok ? [] : result.problems;
};

describe('parseManifest', () => {
  it('accepts the smallest manifest and fills in defaults', () => {
    expect(parse({})).toMatchObject({
      ok: true,
      manifest: { ...MINIMAL, crons: [], permissions: { notifications: false, network: [] } },
    });
  });

  it('accepts an app that uses every part', () => {
    const result = parse({
      ui: {
        entry: 'ui/index.js',
        pages: [PAGE, { route: '/settings', label: 'Settings', settings: true }],
        isolation: 'shadow',
        styles: ['ui/style.css'],
      },
      backend: { entryPoint: 'backend/index.js' },
      crons: [
        { ...JOB, silent: true },
        { name: 'tidy', cron_expr: '0 9 * * 1-5', command: 'echo hi', timezone: 'Europe/London' },
      ],
      permissions: { notifications: true, network: ['api.github.com'] },
      setup: { onInstall: 'node setup.js', configSchema: { type: 'object' } },
      iconPath: 'assets/icon.png',
    });
    expect(result).toMatchObject({
      ok: true,
      manifest: {
        ui: { sidebar: { section: 'Apps', order: 10 } },
        backend: { port: 'auto', healthCheck: '/health' },
        crons: [{ timeout: 1800, enabled: true, auto_pause_after_failures: 5 }, {}],
        setup: { onEnableTimeout: 30 },
      },
    });
  });

  it('keeps unknown fields at every level', () => {
    expect(
      parse({ future: 1, ui: { entry: 'ui/index.js', pages: [PAGE], glow: true } }),
    ).toMatchObject({ ok: true, manifest: { future: 1, ui: { glow: true } } });
  });

  it.each([
    [{ name: undefined }, 'name: is required'],
    [{ name: 'Rain Check' }, 'name: must be lower-case words'],
    [{ name: '../evil' }, 'name: must be lower-case words'],
    [{ name: 'a'.repeat(65) }, 'name: must be at most 64 characters'],
    [{ version: '1.0' }, 'version: must be a version'],
    [{ displayName: 5 }, 'displayName: must be text in quotes'],
    [{ tags: 'one' }, 'tags: must be a list'],
    [{ ui: { entry: 'ui/index.js' } }, 'ui.pages: is required'],
    [{ ui: { pages: [PAGE] } }, 'ui: needs "entry"'],
    [{ ui: { entry: 'index.js', pages: [PAGE] } }, 'ui.entry: must be inside the "ui" folder'],
    [
      { ui: { entry: 'ui/a.js', pages: [PAGE, PAGE] } },
      'ui.pages: must not use the same route twice',
    ],
    [
      { ui: { entry: 'ui/a.js', pages: [PAGE], isolation: 'frame' } },
      'ui.isolation: must be one of: "none", "shadow"',
    ],
    [{ backend: { entryPoint: 'a.js', port: 80 } }, 'backend.port: must be at least 1024'],
    [{ backend: { entryPoint: 'a.js', port: 'any' } }, 'backend.port: must be "auto" or a number'],
    [{ crons: [null] }, 'crons[0]: must be an object'],
    [{ crons: ['check'] }, 'crons[0]: must be an object'],
    [{ permissions: { network: ['https://a.com/x'] } }, 'permissions.network[0]: must be a host'],
    [{ setup: { onEnableTimeout: 301 } }, 'setup.onEnableTimeout: must be at most 300'],
    [{ crons: [{ ...JOB, every: 0 }] }, 'crons[0].every: must be more than 0'],
    [{ crons: [{ ...JOB, every: 1.5 }] }, 'crons[0].every: must be a whole number'],
    [{ crons: [{ ...JOB, timezone: 'Mars/One' }] }, 'crons[0].timezone: must be an IANA timezone'],
    [{ crons: [{ ...JOB, script: 'jobs/check.js' }] }, 'crons[0].script: must be a .js'],
    [{ crons: [{ ...JOB, script: '../check.js:run' }] }, 'crons[0].script: must be a .js'],
    [{ crons: [JOB, JOB] }, 'crons: must not use the same job name twice'],
  ])('explains what is wrong with %j', (fields, problem) => {
    const problems = problemsOf(fields);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(problem);
  });

  it.each([
    '/etc/passwd',
    '../other/icon.png',
    'a/../../b.png',
    'C:/icon.png',
    'a\\b.png',
    'https://a.com/b.png',
  ])('rejects the path %s', (iconPath) => {
    expect(problemsOf({ iconPath })).toEqual([
      expect.stringContaining('iconPath: must be a relative path inside the app folder'),
    ]);
  });

  it.each(['icon.png', './icon.png', 'assets/a..b.png'])('accepts the path %s', (iconPath) => {
    expect(problemsOf({ iconPath })).toEqual([]);
  });

  it('needs exactly one schedule and one thing to run in each job', () => {
    expect(problemsOf({ crons: [{ name: 'none' }] })).toEqual([
      'crons[0]: needs exactly one of "every" and "cron_expr"',
      'crons[0]: needs exactly one of "script" and "command"',
    ]);
    expect(problemsOf({ crons: [{ ...JOB, cron_expr: '* * * * *', command: 'ls' }] })).toHaveLength(
      2,
    );
  });

  it('reports every problem at once', () => {
    expect(problemsOf({ name: 'Bad Name', version: 'x', tags: [1] })).toHaveLength(3);
  });

  it('explains broken JSON and JSON that is not an object', () => {
    expect(parseManifest('{ "name": ')).toMatchObject({
      ok: false,
      problems: [expect.stringContaining("app.json: isn't valid JSON")],
    });
    expect(parseManifest('[]')).toEqual({ ok: false, problems: ['app.json: must be an object'] });
  });
});
