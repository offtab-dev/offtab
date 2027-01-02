import { Button, Input } from '@offtab/app-sdk';
import type { SubmitEvent } from 'react';
import { AppDialogFrame } from './app-dialog';
import { TryExample } from './try-example';
import { useNameApp } from './use-name-app';
import type { MadeApp } from './use-name-app';

const FORM_ID = 'name-app';
const NAME_ID = 'new-app-name';
const HINT_ID = 'new-app-hint';

interface NameFieldProps {
  readonly value: string;
  readonly location: string | undefined;
  readonly problem: string | undefined;
  readonly onChange: (value: string) => void;
}

const NameField = ({ value, location, problem, onChange }: NameFieldProps) => (
  <div className="flex flex-col gap-1.5">
    <label htmlFor={NAME_ID} className="font-semibold">
      Name
    </label>
    <Input
      id={NAME_ID}
      value={value}
      onChange={(event) => {
        onChange(event.target.value);
      }}
      autoComplete="off"
      placeholder="Rain check"
      aria-invalid={problem !== undefined}
      aria-describedby={HINT_ID}
    />
    {/* Always here, so the dialog doesn't change size while the user types. */}
    <p id={HINT_ID} role="status" className="m-0 min-h-lh text-xs wrap-anywhere text-muted">
      {problem !== undefined && <span className="text-danger">{problem}</span>}
      {problem === undefined && location !== undefined && (
        <>
          Created in <span className="font-mono">{location}</span>
        </>
      )}
    </p>
  </div>
);

interface NameAppDialogProps {
  readonly directory: string;
  readonly onMade: (app: MadeApp) => void;
  readonly onTryExample: () => void;
  readonly onClose: () => void;
}

/** Asks for a new app's name, and makes the app. */
export const NameAppDialog = ({ directory, onMade, onTryExample, onClose }: NameAppDialogProps) => {
  const { typed, type, location, problem, canMake, make } = useNameApp(directory, onMade);

  const submit = (event: SubmitEvent): void => {
    event.preventDefault();
    if (canMake) void make();
  };

  return (
    <AppDialogFrame
      title="Add app"
      onClose={onClose}
      actions={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" form={FORM_ID} variant="primary" disabled={!canMake}>
            Create
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={submit}>
        <NameField value={typed} location={location} problem={problem} onChange={type} />
      </form>
      <p className="m-0 text-xs text-muted">
        Already have an app? Copy its folder into <span className="font-mono">{directory}</span>.
      </p>
      <TryExample onClick={onTryExample} />
    </AppDialogFrame>
  );
};
