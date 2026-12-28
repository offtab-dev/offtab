import { RotateCw } from 'lucide-react';
import { useMatch } from 'react-router';
import { useAppsStore } from '../apps/apps-store';
import { useRestartStore } from '../apps/restart-store';
import { IconButton } from './icon-button';

/** Restarts the open app. Nothing on Offtab's own pages. */
export const RestartButton = () => {
  const name = useMatch('/apps/:name/*')?.params.name;
  const app = useAppsStore((state) => state.apps?.find((each) => each.name === name));
  const restart = useRestartStore((state) => state.restart);
  if (!app) return null;
  return (
    <IconButton label="Restart" onClick={() => void restart(app)}>
      <RotateCw size={14} aria-hidden="true" />
    </IconButton>
  );
};
