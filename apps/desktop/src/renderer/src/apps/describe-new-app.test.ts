import { expect, it } from 'vitest';
import { describeNewApp } from './describe-new-app';

const APPS = [{ name: 'hello' }, { name: null }];
const describeName = (typed: string) => describeNewApp(typed, '~/offtab-apps', APPS);

it('says where the app will go', () => {
  expect(describeName('Rain check')).toEqual({ location: '~/offtab-apps/rain-check' });
  expect(describeNewApp('Rain check', '~\\offtab-apps', APPS)).toEqual({
    location: '~\\offtab-apps\\rain-check',
  });
});

it("says why a name can't be used", () => {
  expect(describeName('3D').problem).toContain('Start the name with a letter');
  expect(describeName(' HELLO! ').problem).toBe('You already have an app called hello.');
});

it('says nothing until the user types', () => {
  expect(describeName('  ')).toEqual({});
});
