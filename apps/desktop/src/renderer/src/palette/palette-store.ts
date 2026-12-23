import { create } from 'zustand';

interface PaletteState {
  readonly isOpen: boolean;
  readonly setOpen: (isOpen: boolean) => void;
  readonly toggle: () => void;
}

export const usePaletteStore = create<PaletteState>()((set) => ({
  isOpen: false,
  setOpen: (isOpen) => {
    set({ isOpen });
  },
  toggle: () => {
    set(({ isOpen }) => ({ isOpen: !isOpen }));
  },
}));
