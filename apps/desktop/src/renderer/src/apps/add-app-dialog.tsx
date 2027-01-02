import { useState } from 'react';
import { ExamplesDialog } from './examples-dialog';
import { NameAppDialog } from './name-app-dialog';
import type { MadeApp } from './use-name-app';
import { NewAppDialog } from './new-app-dialog';

/** Whether to make a new app, or to choose from the examples. */
export type WayToAdd = 'new' | 'example';

interface AddAppDialogProps {
  readonly firstWay: WayToAdd;
  /** The apps directory's path, for display. */
  readonly directory: string;
  readonly onClose: () => void;
}

/** Asks for a new app's name and makes it, then says how to build it. Or lists the examples. */
export const AddAppDialog = ({ firstWay, directory, onClose }: AddAppDialogProps) => {
  const [way, setWay] = useState(firstWay);
  const [made, setMade] = useState<MadeApp>();
  if (way === 'example') return <ExamplesDialog onClose={onClose} />;
  if (made) return <NewAppDialog app={made} onClose={onClose} />;
  return (
    <NameAppDialog
      directory={directory}
      onMade={setMade}
      onTryExample={() => {
        setWay('example');
      }}
      onClose={onClose}
    />
  );
};
