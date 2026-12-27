import { Button, Card } from '@offtab/app-sdk';
import type { AppSummary } from '../../../shared/app-summary';
import { useAppSwitchStore } from './app-switch-store';

/** Shown while an app that's on asks for more than the user agreed to. */
export const ReviewNotice = ({ app }: { readonly app: AppSummary }) => {
  const setDialog = useAppSwitchStore((state) => state.setDialog);
  const { name } = app;
  if (name === null || !app.needsReview) return null;
  return (
    <Card role="status" className="flex flex-wrap items-center gap-3">
      <p className="m-0 min-w-50 flex-1">This app has changed, and asks for more.</p>
      <Button
        variant="primary"
        onClick={() => {
          setDialog({ kind: 'review', app, name });
        }}
      >
        Review permissions
      </Button>
    </Card>
  );
};
