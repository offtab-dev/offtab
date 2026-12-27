import { Badge, Button, SettingsCard, SettingsRow, SettingsToggle } from '@offtab/app-sdk';
import type { AppSummary } from '../../../shared/app-summary';
import { useBackendsStore } from '../backends/backends-store';
import { ACTION_LABELS, STATUS_DESCRIPTIONS } from '../backends/describe-status';
import { useNotificationsStore } from '../notifications/notifications-store';
import { unreadIds } from '../notifications/unread-ids';
import { useAppsStore } from './apps-store';

interface AppProps {
  readonly app: AppSummary;
}

const BackendRow = ({ app }: AppProps) => {
  const status = useBackendsStore((state) => state.statuses[app.name ?? '']);
  const control = useBackendsStore((state) => state.control);
  if (!status) return null;

  const { label, tone, actions } = STATUS_DESCRIPTIONS[status];
  const review = 'Turn the app off and on to review its backend.';
  return (
    <SettingsRow label="Backend" {...(status === 'needs-review' && { description: review })}>
      <Badge tone={tone}>{label}</Badge>
      {actions.map((action) => (
        <Button key={action} onClick={() => void control(app, action)}>
          {ACTION_LABELS[action]}
        </Button>
      ))}
    </SettingsRow>
  );
};

const DevModeRow = ({ app: { name, isEnabled, isDevMode, pages } }: AppProps) => {
  const refresh = useAppsStore((state) => state.refresh);
  if (name === null || !isEnabled || pages.length === 0) return null;

  const setDevMode = async (isOn: boolean): Promise<void> => {
    await window.offtab.invoke('apps.setDevMode', { name, isOn });
    await refresh();
  };
  return (
    <SettingsToggle
      label="Dev mode"
      description="Reloads the app's page when its files change."
      isOn={isDevMode}
      onChange={(isOn) => void setDevMode(isOn)}
    />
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
    <BackendRow app={app} />
    <DevModeRow app={app} />
    <FolderRow app={app} />
    <NotificationsRow app={app} />
  </SettingsCard>
);
