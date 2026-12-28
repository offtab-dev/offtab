import { manifestSchema } from '@offtab/manifest/manifest-schema';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { BackendDeps } from './backend-process';
import { createBackends } from './backends';

vi.mock('./backend', () => ({
  runBackend: () => ({
    getConnection: () => undefined,
    getStatus: () => 'starting',
    started: new Promise(() => undefined),
    stop: () => Promise.resolve(),
  }),
}));

// The fake clock doesn't reach Node's own promise timers.
vi.mock('node:timers/promises', () => ({
  setTimeout: (ms: number) => new Promise((resolve) => setTimeout(resolve, ms)),
}));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

it('waits 10 seconds at most for a backend to start', async () => {
  const { backend: config } = manifestSchema.parse({
    name: 'hello',
    version: '1.0.0',
    displayName: 'Hello',
    description: 'Hi.',
    backend: { entryPoint: 'server.js' },
  });
  if (!config) throw new Error('No backend');
  const backends = createBackends({} as BackendDeps);
  backends.run({ name: 'hello', path: '/hello', config }, '1.0.0');
  const onAnswer = vi.fn();
  const waitForAnswer = async () => {
    onAnswer(await backends.connectionTo('hello'));
  };
  const finished = waitForAnswer();

  await vi.advanceTimersByTimeAsync(9900);
  expect(onAnswer).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(200);
  await finished;
  expect(onAnswer).toHaveBeenCalledWith(undefined);
});
