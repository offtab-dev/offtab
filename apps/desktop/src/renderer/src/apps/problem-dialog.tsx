import type { AppSummary } from '../../../shared/app-summary';
import { Button } from '../components/ui/button';
import { AppDialogFrame } from './app-dialog';

interface ProblemDialogProps {
  readonly app: AppSummary;
  readonly problems: readonly string[];
  readonly onClose: () => void;
}

/** Says why an app can't be used, or why turning it on or off failed. */
export const ProblemDialog = ({ app, problems, onClose }: ProblemDialogProps) => (
  <AppDialogFrame
    title={`${app.displayName} has a problem`}
    onClose={onClose}
    actions={
      <>
        <Button
          onClick={() => void window.offtab.invoke('apps.showInFolder', { folder: app.folder })}
        >
          Show in folder
        </Button>
        <Button variant="primary" onClick={onClose}>
          Close
        </Button>
      </>
    }
  >
    <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
      {problems.map((problem) => (
        <li key={problem} className="wrap-anywhere">
          {problem}
        </li>
      ))}
    </ul>
  </AppDialogFrame>
);
