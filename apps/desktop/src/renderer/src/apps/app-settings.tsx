import { Badge, Button, SettingsCard, SettingsRow } from '@offtab/app-sdk';
import type { AppSummary } from '../../../shared/app-summary';
import { useBackendsStore } from '../backends/backends-store';
import { STATUS_DESCRIPTIONS } from '../backends/describe-status';
import { useNotificationsStore } from '../notifications/notifications-store';
import { unreadIds } from '../notifications/unread-ids';
import { useRestartStore } from './restart-store';

interface AppProps {
  readonly app: AppSummary;
}

/** Shows how the backend is doing, for an app that has one. */
const StatusBadge = ({ appName }: { readonly appName: string }) => {
  const status = useBackendsStore((state) => state.statuses[appName]);
  if (!status) return null;
  const { label, tone } = STATUS_DESCRIPTIONS[status];
  return (
    <span title="Backend">
      <Badge tone={tone}>{label}</Badge>
    </span>
  );
};

const RestartRow = ({ app }: AppProps) => {
  const restart = useRestartStore((state) => state.restart);
  if (app.name === null || !app.isEnabled) return null;
  return (
    <SettingsRow label="Restart" description="Shows your latest changes.">
      <StatusBadge appName={app.name} />
      <Button onClick={() => void restart(app)}>Restart</Button>
    </SettingsRow>
  );
};

const FolderRow = ({ app: { folder, location } }: AppProps) => (
  <SettingsRow label="Folder" description={<span className="font-mono">{location}</span>}>
    <Button onClick={() => void window.offtab.invoke('apps.showInFolder', { folder })}>
      Show in folder
    </Button>
  </SettingsRow>
);

const NotificationsRow = ({ app }: AppProps) => {
  const { notifications, markRead } = useNotificationsStore();
  const unread = app.name === null ? [] : unreadIds(notifications, app.name);
  if (unread.length === 0) return null;
  return (
    <SettingsRow label="Notifications" description={`${String(unread.length)} unread`}>
      <Button onClick={() => void markRead(unread)}>Mark as read</Button>
    </SettingsRow>
  );
};

/** What the user can change about an app. Only has the rows that apply to it. */
export const AppSettings = ({ app }: AppProps) => (
  <SettingsCard>
    <RestartRow app={app} />
    <FolderRow app={app} />
    <NotificationsRow app={app} />
  </SettingsCard>
);
