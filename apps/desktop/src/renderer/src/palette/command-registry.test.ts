import { describe, expect, it, vi } from 'vitest';
import { createCommandRegistry } from './command-registry';
import type { PaletteCommand } from './command-registry';

const command = (id: string, title = id): PaletteCommand => ({
  id,
  title,
  group: 'Go to',
  run: () => undefined,
});

describe('command registry', () => {
  it('lists registered commands in the order they were added', () => {
    const registry = createCommandRegistry();
    registry.register([command('a'), command('b')]);
    registry.register([command('c')]);
    expect(registry.list().map((entry) => entry.id)).toEqual(['a', 'b', 'c']);
  });

  it('removes commands with the function register returns', () => {
    const registry = createCommandRegistry();
    registry.register([command('a')]);
    const unregister = registry.register([command('b'), command('c')]);
    unregister();
    expect(registry.list().map((entry) => entry.id)).toEqual(['a']);
  });

  it('replaces a command with the same id, and the old unregister leaves the new one', () => {
    const registry = createCommandRegistry();
    const unregisterOld = registry.register([command('theme', 'Use light theme')]);
    registry.register([command('theme', 'Use dark theme')]);
    unregisterOld();
    expect(registry.list().map((entry) => entry.title)).toEqual(['Use dark theme']);
  });

  it('tells subscribers about changes, and returns a stable list between changes', () => {
    const registry = createCommandRegistry();
    const listener = vi.fn();
    const unsubscribe = registry.subscribe(listener);
    registry.register([command('a')]);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(registry.list()).toBe(registry.list());

    unsubscribe();
    registry.register([command('b')]);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
