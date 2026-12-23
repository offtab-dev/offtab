import { create } from 'zustand';

interface SidebarState {
  readonly isCollapsed: boolean;
  /** Collapses or expands the sidebar and saves the choice. */
  readonly setCollapsed: (isCollapsed: boolean) => void;
}

export const useSidebarStore = create<SidebarState>()((set) => ({
  isCollapsed: false,
  setCollapsed: (isCollapsed) => {
    set({ isCollapsed });
    void window.offtab.invoke('ui.setSidebarCollapsed', { collapsed: isCollapsed });
  },
}));

/** Sets the saved state at startup, without saving it again. */
export const initSidebar = (isCollapsed: boolean): void => {
  useSidebarStore.setState({ isCollapsed });
};
