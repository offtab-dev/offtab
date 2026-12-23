import { useEffect, useState } from 'react';

/** Whether the window is maximised. Maximising always resizes the page, so check on resize. */
export const useIsMaximized = (): boolean => {
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    const refresh = async () => {
      const state = await window.offtab.invoke('window.getState');
      if (isCurrent) setIsMaximized(state.isMaximized);
    };
    const onResize = () => void refresh();

    void refresh();
    window.addEventListener('resize', onResize);
    return () => {
      isCurrent = false;
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return isMaximized;
};
