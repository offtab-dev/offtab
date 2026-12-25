import { create } from 'zustand';

interface NotificationsPanelState {
  readonly isOpen: boolean;
  readonly setOpen: (isOpen: boolean) => void;
}

export const useNotificationsPanelStore = create<NotificationsPanelState>()((set) => ({
  isOpen: false,
  setOpen: (isOpen) => {
    set({ isOpen });
  },
}));
