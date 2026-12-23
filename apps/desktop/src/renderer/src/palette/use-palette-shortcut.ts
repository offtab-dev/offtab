import { useEffect } from 'react';
import { usePaletteStore } from './palette-store';

/** Ctrl+K, or Cmd+K on macOS, toggles the palette. */
export const usePaletteShortcut = (platform: string): void => {
  const toggle = usePaletteStore((state) => state.toggle);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const hasModifier = platform === 'darwin' ? event.metaKey : event.ctrlKey;
      if (!hasModifier || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'k') return;
      event.preventDefault();
      toggle();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [platform, toggle]);
};

export const paletteShortcutLabel = (platform: string): string =>
  platform === 'darwin' ? '⌘K' : 'Ctrl K';
