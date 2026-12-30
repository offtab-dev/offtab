import { Button } from '@offtab/app-sdk';
import { useState } from 'react';
import { AppDialogFrame } from './app-dialog';
import type { MadeApp } from './use-name-app';

const PROMPT = 'Read AGENTS.md, then build this Offtab app: [describe your app]';

const CopyPromptButton = () => {
  const [label, setLabel] = useState('Copy prompt');

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(PROMPT);
      setLabel('Copied');
    } catch {
      setLabel("Couldn't copy");
    }
  };

  return (
    <Button variant="primary" onClick={() => void copy()}>
      <span aria-live="polite">{label}</span>
    </Button>
  );
};

interface NewAppDialogProps {
  readonly app: MadeApp;
  readonly onClose: () => void;
}

/** Says where a new app is, and how to build it with an AI tool or by hand. */
export const NewAppDialog = ({ app, onClose }: NewAppDialogProps) => (
  <AppDialogFrame
    title={`${app.displayName} is ready`}
    onClose={onClose}
    actions={
      <>
        <Button
          className="mr-auto"
          onClick={() => void window.offtab.invoke('apps.showInFolder', { folder: app.name })}
        >
          Show in folder
        </Button>
        <Button onClick={onClose}>Done</Button>
        <CopyPromptButton />
      </>
    }
  >
    <p className="m-0 wrap-anywhere">
      Your app is in <span className="font-mono text-xs">{app.location}</span>.
    </p>
    <div className="flex flex-col gap-1.5">
      <h3 className="m-0 font-semibold">Build it with an AI tool</h3>
      <p className="m-0 text-xs text-muted">
        Open the folder in Claude Code, Cursor or Copilot, and paste this.
      </p>
      <p className="m-0 rounded-md bg-control p-3 font-mono text-xs">{PROMPT}</p>
    </div>
    <div className="flex flex-col gap-1.5">
      <h3 className="m-0 font-semibold">Or write it yourself</h3>
      <p className="m-0 text-xs text-muted">The folder's README.md says what each file is for.</p>
    </div>
  </AppDialogFrame>
);
