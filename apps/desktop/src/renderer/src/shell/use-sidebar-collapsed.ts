import { useState } from 'react';

/** Whether the sidebar is collapsed, saved to `state.json` whenever it changes. */
export const useSidebarCollapsed = (initial: boolean) => {
  const [isCollapsed, setIsCollapsed] = useState(initial);

  const setCollapsed = (collapsed: boolean) => {
    setIsCollapsed(collapsed);
    void window.offtab.invoke('ui.setSidebarCollapsed', { collapsed });
  };

  return {
    isCollapsed,
    collapse: () => {
      setCollapsed(true);
    },
    expand: () => {
      setCollapsed(false);
    },
  };
};
