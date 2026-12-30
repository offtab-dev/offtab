import { useState } from 'react';
import { NameAppDialog } from './name-app-dialog';
import type { MadeApp } from './use-name-app';
import { NewAppDialog } from './new-app-dialog';

interface AddAppDialogProps {
  /** The apps directory's path, for display. */
  readonly directory: string;
  readonly onClose: () => void;
}

/** Asks for a new app's name and makes it, then says how to build it. */
export const AddAppDialog = ({ directory, onClose }: AddAppDialogProps) => {
  const [made, setMade] = useState<MadeApp>();
  if (made) return <NewAppDialog app={made} onClose={onClose} />;
  return <NameAppDialog directory={directory} onMade={setMade} onClose={onClose} />;
};
