import { Button, Input } from '@offtab/app-sdk';
import type { SubmitEvent } from 'react';
import { useAppsDirectoryForm } from './use-apps-directory-form';

const PROBLEM_ID = 'apps-directory-problem';

interface PathFieldProps {
  readonly path: string;
  readonly isInvalid: boolean;
  readonly onChange: (path: string) => void;
  readonly onBrowse: () => void;
}

const PathField = ({ path, isInvalid, onChange, onBrowse }: PathFieldProps) => (
  <>
    <label htmlFor="apps-directory" className="font-semibold">
      Apps directory
    </label>
    <div className="flex gap-2">
      <Input
        id="apps-directory"
        value={path}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        spellCheck={false}
        aria-invalid={isInvalid}
        aria-describedby={isInvalid ? PROBLEM_ID : undefined}
        className="flex-1 font-mono text-xs"
      />
      <Button onClick={onBrowse}>Browse…</Button>
    </div>
  </>
);

interface AppsDirectoryFormProps {
  readonly initialPath: string;
  readonly isMissing: boolean;
}

/** Asks for the apps directory, then opens Manage apps. */
export const AppsDirectoryForm = ({ initialPath, isMissing }: AppsDirectoryFormProps) => {
  const { path, problem, isSaving, changePath, browse, save } = useAppsDirectoryForm(initialPath);
  const willRecreate = isMissing && path === initialPath;

  const submit = (event: SubmitEvent): void => {
    event.preventDefault();
    void save();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <PathField
        path={path}
        isInvalid={problem !== undefined}
        onChange={changePath}
        onBrowse={() => void browse()}
      />
      {problem !== undefined && (
        <p id={PROBLEM_ID} role="alert" className="m-0 text-xs text-danger">
          {problem}
        </p>
      )}
      <Button type="submit" variant="primary" disabled={isSaving} className="mt-4 self-end">
        {willRecreate ? 'Create it again' : 'Continue'}
      </Button>
    </form>
  );
};
