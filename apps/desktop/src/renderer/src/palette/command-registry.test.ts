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
    registry.getState().register([command('a'), command('b')]);
    registry.getState().register([command('c')]);
    expect(registry.getState().commands.map((entry) => entry.id)).toEqual(['a', 'b', 'c']);
  });

  it('removes commands with the function register returns', () => {
    const registry = createCommandRegistry();
    registry.getState().register([command('a')]);
    const unregister = registry.getState().register([command('b'), command('c')]);
    unregister();
    expect(registry.getState().commands.map((entry) => entry.id)).toEqual(['a']);
  });

  it('replaces a command with the same id, and the old unregister leaves the new one', () => {
    const registry = createCommandRegistry();
    const unregisterOld = registry.getState().register([command('theme', 'Use light theme')]);
    registry.getState().register([command('theme', 'Use dark theme')]);
    unregisterOld();
    expect(registry.getState().commands.map((entry) => entry.title)).toEqual(['Use dark theme']);
  });

  it('tells subscribers about changes, and keeps the same list between changes', () => {
    const registry = createCommandRegistry();
    const listener = vi.fn();
    const unsubscribe = registry.subscribe(listener);
    registry.getState().register([command('a')]);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(registry.getState().commands).toBe(registry.getState().commands);

    unsubscribe();
    registry.getState().register([command('b')]);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
