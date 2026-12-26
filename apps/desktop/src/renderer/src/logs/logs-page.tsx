import { Badge, Button, PageHeader } from '@offtab/app-sdk';
import { Navigate, useParams } from 'react-router';
import type { AppSummary } from '../../../shared/app-summary';
import type { BackendStatus } from '../../../shared/backend-status';
import { useAppsStore } from '../apps/apps-store';
import { useBackendsStore } from '../backends/backends-store';
import { ACTION_LABELS, STATUS_DESCRIPTIONS } from '../backends/describe-status';
import { LogView } from './log-view';

interface BackendControlsProps {
  readonly app: AppSummary;
  readonly status: BackendStatus;
}

const BackendControls = ({ app, status }: BackendControlsProps) => {
  const control = useBackendsStore((state) => state.control);
  const { label, tone, actions } = STATUS_DESCRIPTIONS[status];
  return (
    <>
      <Badge tone={tone}>{label}</Badge>
      {actions.map((action) => (
        <Button key={action} onClick={() => void control(app, action)}>
          {ACTION_LABELS[action]}
        </Button>
      ))}
    </>
  );
};

/** An app's log, and its backend's status and controls. */
export const LogsPage = () => {
  const { name = '' } = useParams();
  const app = useAppsStore((state) => state.apps?.find((each) => each.name === name));
  const status = useBackendsStore((state) => state.statuses[name]);
  if (!app) return <Navigate to="/apps" replace />;

  return (
    <div className="flex h-full flex-col gap-4 px-7 py-6">
      <PageHeader
        title={`${app.displayName} logs`}
        actions={status && <BackendControls app={app} status={status} />}
      >
        {status === 'needs-review' && 'Turn the app off and on to review its backend.'}
      </PageHeader>
      <LogView key={name} name={name} />
    </div>
  );
};
