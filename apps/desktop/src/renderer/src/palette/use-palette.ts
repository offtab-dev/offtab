import { useCallback, useState } from 'react';
import { useCoreCommands } from './use-core-commands';
import { usePaletteShortcut } from './use-palette-shortcut';

/** The palette's open state, its shortcut and Offtab's own commands. */
export const usePalette = (platform: string) => {
  const [isOpen, setIsOpen] = useState(false);
  const toggle = useCallback(() => {
    setIsOpen((wasOpen) => !wasOpen);
  }, []);
  usePaletteShortcut(platform, toggle);
  useCoreCommands();

  const open = () => {
    setIsOpen(true);
  };
  return { isOpen, setIsOpen, open };
};
