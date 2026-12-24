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
    <label htmlFor="apps-directory" className="font-medium">
      Apps directory
    </label>
    <div className="flex gap-2">
      <input
        id="apps-directory"
        value={path}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        spellCheck={false}
        aria-invalid={isInvalid}
        aria-describedby={isInvalid ? PROBLEM_ID : undefined}
        className="h-9 min-w-0 flex-1 rounded-md border border-line bg-panel px-3 font-mono"
      />
      <button
        type="button"
        onClick={onBrowse}
        className="h-9 rounded-md border border-line bg-panel px-3.5 font-medium hover:bg-hover"
      >
        Browse…
      </button>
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
      <button
        type="submit"
        disabled={isSaving}
        className="mt-4 h-9 self-end rounded-md bg-accent px-4.5 font-semibold text-on-accent disabled:opacity-60"
      >
        {willRecreate ? 'Create it again' : 'Continue'}
      </button>
    </form>
  );
};
