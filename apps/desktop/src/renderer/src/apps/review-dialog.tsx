import { Button } from '@offtab/app-sdk';
import type { AppSummary } from '../../../shared/app-summary';
import { AppDialogFrame } from './app-dialog';
import { Commands, Permissions } from './approval-sections';
import { useReview } from './use-review';

interface ReviewDialogProps {
  readonly app: AppSummary;
  readonly name: string;
  readonly onClose: () => void;
}

/** Shows what an app asks for. Nothing new runs until the user agrees. */
export const ReviewDialog = ({ app, name, onClose }: ReviewDialogProps) => {
  const { review, problem, isEnabling, approve } = useReview(name, onClose);

  const agreeLabel = app.isEnabled ? 'Approve' : 'Turn on';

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
            {isEnabling ? 'Setting up…' : agreeLabel}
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
