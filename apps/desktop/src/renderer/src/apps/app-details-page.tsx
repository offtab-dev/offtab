import { Card, PageHeader, Toggle } from '@offtab/app-sdk';
import { ArrowLeft, Settings } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router';
import { appPagePath } from '../../../shared/app-page-path';
import type { AppSummary } from '../../../shared/app-summary';
import { LogView } from '../logs/log-view';
import { AppGlyph } from './app-glyph';
import { AppSettings } from './app-settings';
import { useAppSwitchStore } from './app-switch-store';
import { Commands } from './approval-sections';
import { useAppsStore } from './apps-store';
import { PermissionSettings } from './permission-settings';
import { ReviewNotice } from './review-notice';
import { SandboxWarning } from './sandbox-warning';
import { useApproval } from './use-approval';

const ICON_SIZE = 14;

interface AppProps {
  readonly app: AppSummary;
}

const Header = ({ app }: AppProps) => {
  const { busyFolders, switchApp } = useAppSwitchStore();
  const { displayName, version, description, isEnabled, problems } = app;
  return (
    <div className="flex items-center gap-3">
      <AppGlyph icon={app.icon} color={app.color} size="large" />
      <div className="min-w-0 flex-1">
        <PageHeader
          title={displayName}
          actions={
            <Toggle
              label={`Enable ${displayName}`}
              isOn={isEnabled}
              disabled={problems.length > 0 || busyFolders.has(app.folder)}
              onChange={(isOn) => void switchApp(app, isOn)}
            />
          }
        >
          {[version, description].filter((text) => text !== null).join(' · ')}
        </PageHeader>
      </div>
    </div>
  );
};

/** To the Settings page that the app made, if it has one. This page has Offtab's settings for it. */
const OwnSettingsLink = ({ app: { name, displayName, isEnabled, pages } }: AppProps) => {
  const page = pages.find(({ isSettings }) => isSettings);
  if (name === null || !isEnabled || !page) return null;
  return (
    <Link
      to={appPagePath(name, page.route)}
      className="flex items-center gap-1.5 self-start text-accent-text hover:underline"
    >
      <Settings size={ICON_SIZE} aria-hidden="true" />
      Open {displayName}'s settings
    </Link>
  );
};

const Problems = ({ problems }: Pick<AppSummary, 'problems'>) => (
  <Card role="alert">
    <h2 className="m-0 mb-1.5 font-semibold text-danger">Problems</h2>
    <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
      {problems.map((problem) => (
        <li key={problem} className="wrap-anywhere">
          {problem}
        </li>
      ))}
    </ul>
  </Card>
);

const Approval = ({ app }: AppProps) => {
  const grants = useApproval(app);
  if (!grants) return null;
  return (
    <>
      <PermissionSettings app={app} grants={grants} />
      <SandboxWarning grants={grants} />
      <Card>
        <Commands hooks={grants.hooks} />
      </Card>
    </>
  );
};

const Details = ({ app }: AppProps) => (
  <div className="flex max-w-200 flex-col gap-5 px-7 pt-2 pb-7">
    <Link to="/apps" className="flex items-center gap-1.5 self-start text-muted hover:text-text">
      <ArrowLeft size={ICON_SIZE} aria-hidden="true" />
      Manage apps
    </Link>
    <Header app={app} />
    <ReviewNotice app={app} />
    <OwnSettingsLink app={app} />
    {app.problems.length > 0 && <Problems problems={app.problems} />}
    <AppSettings app={app} />
    <Approval app={app} />
    {/* With a conflict, the log could belong to the other folder. */}
    {app.name !== null && app.state !== 'conflict' && (
      <section className="flex flex-col gap-2">
        <h2 className="m-0 font-semibold">Logs</h2>
        <LogView name={app.name} />
      </section>
    )}
  </div>
);

/** Everything about one app: its settings, what it may do, and its log. */
export const AppDetailsPage = () => {
  const { folder } = useParams();
  const app = useAppsStore((state) => state.apps?.find((each) => each.folder === folder));
  if (!app || app.state === 'missing') return <Navigate to="/apps" replace />;
  return <Details key={`${app.folder} ${app.name ?? ''}`} app={app} />;
};
