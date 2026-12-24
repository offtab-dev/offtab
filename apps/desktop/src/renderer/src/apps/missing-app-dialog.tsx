import { useState } from 'react';
import { Button } from '../components/ui/button';
import { messageOf } from '../ipc-error';
import { AppDialogFrame } from './app-dialog';
import { useAppsStore } from './apps-store';

interface MissingAppDialogProps {
  readonly name: string;
  readonly location: string;
  /** Leaves the question for the next time Offtab starts. */
  readonly onLater: () => void;
}

/** Asks what to do with the data of an app whose folder has gone. */
export const MissingAppDialog = ({ name, location, onLater }: MissingAppDialogProps) => {
  const refresh = useAppsStore((state) => state.refresh);
  const [problem, setProblem] = useState<string>();

  const forget = async (shouldKeepData: boolean): Promise<void> => {
    try {
      await window.offtab.invoke('apps.forget', { name, shouldKeepData });
      await refresh();
    } catch (error) {
      setProblem(messageOf(error));
    }
  };

  return (
    <AppDialogFrame
      title={`Keep the data from ${name}?`}
      onClose={onLater}
      actions={
        <>
          <Button onClick={onLater}>Ask me later</Button>
          <Button variant="danger" onClick={() => void forget(false)}>
            Delete data
          </Button>
          <Button variant="primary" onClick={() => void forget(true)}>
            Keep data
          </Button>
        </>
      }
    >
      <p className="m-0 wrap-anywhere">
        <span className="font-mono text-xs">{location}</span> has gone.
      </p>
      {problem !== undefined && (
        <p role="alert" className="m-0 text-danger">
          {problem}
        </p>
      )}
    </AppDialogFrame>
  );
};
