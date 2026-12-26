import { Badge, Button, Toggle } from '@offtab/app-sdk';
import type { ReactNode } from 'react';
import type { AppSummary } from '../../../shared/app-summary';
import { useBackendsStore } from '../backends/backends-store';
import { ACTION_LABELS, STATUS_DESCRIPTIONS } from '../backends/describe-status';
import { useNotificationsStore } from '../notifications/notifications-store';
import { unreadIds } from '../notifications/unread-ids';
import { useAppsStore } from './apps-store';

interface SettingRowProps {
  readonly title: string;
  readonly description?: ReactNode;
  /** The controls, on the right. */
  readonly children: ReactNode;
}

const SettingRow = ({ title, description, children }: SettingRowProps) => (
  <section
    aria-label={title}
    className="flex min-h-13 items-center gap-2.5 border-line px-4 py-2.5 not-first:border-t"
  >
    <div className="min-w-0 flex-1">
      <h2 className="m-0 font-semibold">{title}</h2>
      {description !== undefined && (
        <p className="m-0 text-xs wrap-anywhere text-muted">{description}</p>
      )}
    </div>
    {children}
  </section>
);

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
    <SettingRow title="Backend" {...(status === 'needs-review' && { description: review })}>
      <Badge tone={tone}>{label}</Badge>
      {actions.map((action) => (
        <Button key={action} onClick={() => void control(app, action)}>
          {ACTION_LABELS[action]}
        </Button>
      ))}
    </SettingRow>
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
    <SettingRow title="Dev mode" description="Reloads the app's page when its files change.">
      <Toggle label="Dev mode" isOn={isDevMode} onChange={(isOn) => void setDevMode(isOn)} />
    </SettingRow>
  );
};

const FolderRow = ({ app: { folder, location } }: AppProps) => (
  <SettingRow title="Folder" description={<span className="font-mono">{location}</span>}>
    <Button onClick={() => void window.offtab.invoke('apps.showInFolder', { folder })}>
      Show in folder
    </Button>
  </SettingRow>
);

const NotificationsRow = ({ app }: AppProps) => {
  const { notifications, markRead } = useNotificationsStore();
  const unread = app.name === null ? [] : unreadIds(notifications, app.name);
  if (unread.length === 0) return null;
  return (
    <SettingRow title="Notifications" description={`${String(unread.length)} unread`}>
      <Button onClick={() => void markRead(unread)}>Mark as read</Button>
    </SettingRow>
  );
};

/** What the user can change about an app. Only has the rows that apply to it. */
export const AppSettings = ({ app }: AppProps) => (
  <div className="rounded-lg border border-line bg-panel">
    <BackendRow app={app} />
    <DevModeRow app={app} />
    <FolderRow app={app} />
    <NotificationsRow app={app} />
  </div>
);
