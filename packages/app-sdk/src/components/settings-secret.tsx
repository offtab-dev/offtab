import { useEffect, useId, useState } from 'react';
import type { ReactNode, SubmitEvent } from 'react';
import { useSecrets } from '../hooks.ts';
import { Badge } from './badge.tsx';
import { Button } from './button.tsx';
import { Input } from './input.tsx';
import { descriptionIdOf, SettingsRow } from './settings-row.tsx';

export interface SettingsSecretProps {
  readonly label: string;
  readonly description?: ReactNode;
  /** The key to save it with. The app's backend reads it with `getSecret`. */
  readonly secretKey: string;
  /** Called after it's saved or removed. Never has the secret itself. */
  readonly onChange?: (isSaved: boolean) => void;
}

/** Offtab puts a code before the message of a failed call. */
const messageOf = (error: unknown): string =>
  String(error instanceof Error ? error.message : error).replace(/^[A-Z_]+: /, '');

/** Whether a secret is saved, and the calls that change it. */
const useSecret = (key: string) => {
  const { hasSecret, setSecret, deleteSecret } = useSecrets();
  /** `undefined` until Offtab answers. */
  const [isSaved, setIsSaved] = useState<boolean>();
  const [problem, setProblem] = useState('');

  /** Says whether it worked. */
  const run = async (action: () => Promise<boolean>): Promise<boolean> => {
    try {
      setIsSaved(await action());
      setProblem('');
      return true;
    } catch (error) {
      setProblem(messageOf(error));
      return false;
    }
  };

  useEffect(() => {
    void run(() => hasSecret(key));
  }, [hasSecret, key]);

  const save = (value: string) =>
    run(async () => {
      await setSecret(key, value);
      return true;
    });
  const remove = () =>
    run(async () => {
      await deleteSecret(key);
      return false;
    });
  return { isSaved, problem, save, remove };
};

interface SecretFormProps {
  readonly id: string;
  readonly onSave: (value: string) => Promise<void>;
  /** Left out when there's nothing to go back to. */
  readonly onCancel?: (() => void) | undefined;
}

const SecretForm = ({ id, onSave, onCancel }: SecretFormProps) => {
  const [value, setValue] = useState('');
  const submit = (event: SubmitEvent): void => {
    event.preventDefault();
    void onSave(value);
  };
  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2.5">
      <Input
        id={id}
        aria-describedby={descriptionIdOf(id)}
        type="password"
        autoComplete="off"
        required
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
        }}
      />
      <Button type="submit">Save</Button>
      {onCancel && <Button onClick={onCancel}>Cancel</Button>}
    </form>
  );
};

interface SavedSecretProps {
  readonly onReplace: () => void;
  readonly onRemove: () => void;
}

const SavedSecret = ({ onReplace, onRemove }: SavedSecretProps) => (
  <>
    <Badge tone="ok">Saved</Badge>
    <Button onClick={onReplace}>Replace</Button>
    <Button variant="danger" onClick={onRemove}>
      Remove
    </Button>
  </>
);

/** A password or token. It's saved encrypted, and never shown again. */
export const SettingsSecret = ({
  label,
  description,
  secretKey,
  onChange,
}: SettingsSecretProps) => {
  const id = useId();
  const { isSaved, problem, save, remove } = useSecret(secretKey);
  const [isReplacing, setIsReplacing] = useState(false);
  const isEditing = isSaved === false || isReplacing;

  const startReplacing = (): void => {
    setIsReplacing(true);
  };
  const stopReplacing = (): void => {
    setIsReplacing(false);
  };
  const saveAndClose = async (value: string): Promise<void> => {
    if (!(await save(value))) return;
    stopReplacing();
    onChange?.(true);
  };
  const removeSaved = async (): Promise<void> => {
    if (await remove()) onChange?.(false);
  };

  const help = problem === '' ? description : <span className="text-danger">{problem}</span>;
  return (
    <SettingsRow label={label} description={help} {...(isEditing && { htmlFor: id })}>
      {isEditing && (
        <SecretForm
          id={id}
          onSave={saveAndClose}
          onCancel={isReplacing ? stopReplacing : undefined}
        />
      )}
      {isSaved && !isReplacing && (
        <SavedSecret onReplace={startReplacing} onRemove={() => void removeSaved()} />
      )}
    </SettingsRow>
  );
};
