import { expect, it } from 'vitest';
import { findReady } from './find-ready.js';

/** Checks these in turn. Each has the state of pull requests 1, 2 and so on. */
const follow = (checks, login = () => 'dev-sam') => {
  let saved = null;
  return checks.map((states, index) => {
    const pullRequests = states.map((state, id) => ({ id: id + 1, state }));
    const { ready, newlyReady } = findReady({ login: login(index), pullRequests }, saved);
    saved = ready;
    return newlyReady.map(({ id }) => id);
  });
};

it('gives each one once, when it becomes ready', () => {
  const checks = [
    ['waitingForReviews', 'draft'],
    ['ready', 'draft'],
    ['ready', 'draft'],
    ['ready', 'ready', 'ready'],
  ];
  expect(follow(checks)).toEqual([[], [1], [], [2, 3]]);
});

it('gives one again if it stopped being ready in between', () => {
  expect(follow([['draft'], ['ready'], ['checksRunning'], ['ready']])).toEqual([[], [1], [], [1]]);
});

it('waits while GitHub works it out', () => {
  expect(follow([['ready'], ['unknown'], ['unknown'], ['ready']])).toEqual([[], [], [], []]);
  expect(follow([['blocked'], ['unknown'], ['ready']])).toEqual([[], [], [1]]);
});

it("leaves out what was already ready at a person's first check", () => {
  expect(follow([['ready']])).toEqual([[]]);
  const login = (index) => (index === 0 ? 'dev-sam' : 'dev-alex');
  expect(follow([['draft'], ['ready'], ['ready', 'ready']], login)).toEqual([[], [], [2]]);
});
