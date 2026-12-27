import { expect, it } from 'vitest';
import { addConfigDefaults, findConfigProblems, findSchemaProblem } from './config-schema.ts';

const SCHEMA = {
  properties: {
    team: { type: 'string' },
    minutes: { type: 'integer', minimum: 2, default: 10 },
    alerts: {
      type: 'object',
      default: {},
      properties: { goals: { type: 'boolean', default: true } },
    },
  },
  required: ['team'],
};

it('fills in defaults at every level, and keeps what was saved', () => {
  expect(addConfigDefaults(SCHEMA, {})).toEqual({ minutes: 10, alerts: { goals: true } });
  const saved = { team: 'Everton', minutes: 'old', alerts: { goals: false }, extra: null };
  expect(addConfigDefaults(SCHEMA, saved)).toEqual(saved);
});

it.each([
  [{ team: 'Everton' }, []],
  [{ team: 'Everton', extra: 1 }, []],
  [{}, ['team: is required']],
  [{ team: 'Everton', minutes: 1 }, ['minutes: must be at least 2']],
  [{ team: 8, alerts: { goals: 'yes' } }, ['team: must be text', 'alerts.goals: must be true']],
])('finds what is wrong with the config %j', (config, problems) => {
  const expected = problems.map((problem) => expect.stringContaining(problem) as unknown);
  expect(findConfigProblems(SCHEMA, config)).toEqual(expected);
});

it('says why a schema can not be used', () => {
  expect(findSchemaProblem(SCHEMA)).toBeUndefined();
  expect(findSchemaProblem({ properties: { team: { type: 'words' } } })).toContain('words');
});
