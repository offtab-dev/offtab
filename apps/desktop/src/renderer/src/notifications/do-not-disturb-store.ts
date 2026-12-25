import { create } from 'zustand';

interface DoNotDisturbState {
  readonly isOn: boolean;
  /** Turns pop-ups off or on, and saves the choice. */
  readonly setOn: (isOn: boolean) => void;
}

export const useDoNotDisturbStore = create<DoNotDisturbState>()((set) => ({
  isOn: false,
  setOn: (isOn) => {
    set({ isOn });
    void window.offtab.invoke('ui.setDoNotDisturb', { isOn });
  },
}));

/** Sets the saved state at startup, without saving it again. */
export const initDoNotDisturb = (isOn: boolean): void => {
  useDoNotDisturbStore.setState({ isOn });
};
