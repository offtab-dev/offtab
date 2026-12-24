import type { AppApproval } from '../../../shared/app-approval';
import type { AppSummary } from '../../../shared/app-summary';
import { HOOK_NAMES } from '../../../shared/hook-names';
import { Button } from '../components/ui/button';
import { AppDialogFrame } from './app-dialog';
import { describePermissions } from './describe-permissions';
import { useReview } from './use-review';

const HOOK_LABELS = {
  onInstall: 'When installed',
  onUpdate: 'When updated',
  onEnable: 'When turned on',
  onDisable: 'When turned off',
  onUninstall: 'When removed',
} as const;

const Permissions = ({ permissions }: Pick<AppApproval, 'permissions'>) => {
  const descriptions = describePermissions(permissions);
  return (
    <section>
      <h3 className="m-0 font-semibold">Permissions</h3>
      <p className="mt-0.5 mb-2 text-xs text-muted">
        {descriptions.length === 0 ? 'None.' : "Offtab doesn't enforce these yet."}
      </p>
      <ul className="m-0 flex list-disc flex-col gap-1 pl-5">
        {descriptions.map((description) => (
          <li key={description} className="wrap-anywhere">
            {description}
          </li>
        ))}
      </ul>
    </section>
  );
};

const Commands = ({ hooks }: Pick<AppApproval, 'hooks'>) => {
  const used = HOOK_NAMES.filter((hook) => hooks[hook] !== undefined);
  return (
    <section>
      <h3 className="m-0 font-semibold">Setup commands</h3>
      <p className="mt-0.5 mb-2 text-xs text-muted">
        {used.length === 0 ? 'None.' : 'These have full access to your files.'}
      </p>
      <dl className="m-0 flex flex-col gap-2">
        {used.map((hook) => (
          <div key={hook}>
            <dt className="text-xs text-muted">{HOOK_LABELS[hook]}</dt>
            <dd className="m-0 mt-0.5 rounded-md border border-line bg-bg px-2.5 py-1.5 font-mono text-xs wrap-anywhere whitespace-pre-wrap">
              {hooks[hook]}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

interface ReviewDialogProps {
  readonly app: AppSummary;
  readonly name: string;
  readonly onClose: () => void;
}

/** Shows what an app can do before it's turned on. Nothing runs until the user agrees. */
export const ReviewDialog = ({ app, name, onClose }: ReviewDialogProps) => {
  const { review, problem, isEnabling, approve } = useReview(name, onClose);

  const close = (): void => {
    if (!isEnabling) onClose();
  };

  return (
    <AppDialogFrame
      title={`Review ${app.displayName}`}
      onClose={close}
      actions={
        <>
          <Button onClick={close} disabled={isEnabling}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!review || isEnabling}
            onClick={() => {
              if (review) void approve(review);
            }}
          >
            {isEnabling ? 'Setting up…' : 'Turn on'}
          </Button>
        </>
      }
    >
      {app.state !== 'new' && <p className="m-0">Changed since your last review.</p>}
      {review && <Permissions permissions={review.permissions} />}
      {review && <Commands hooks={review.hooks} />}
      {problem !== undefined && (
        <p role="alert" className="m-0 text-danger wrap-anywhere">
          {problem}
        </p>
      )}
    </AppDialogFrame>
  );
};
