import { Navigate, useParams } from 'react-router';
import { appPagePath } from '../../../shared/app-page-path';
import { useAppsStore } from './apps-store';
import { MountedPage } from './mounted-page';

/** Shows an app's page. Goes back to Manage apps if the app is turned off or removed. */
export const AppPage = () => {
  const { name = '', '*': rest = '' } = useParams();
  const app = useAppsStore((state) => state.apps?.find((each) => each.name === name));
  const [firstPage] = app?.pages ?? [];
  if (!app?.isEnabled || !firstPage) return <Navigate to="/apps" replace />;

  const page = app.pages.find(({ route }) => route === `/${rest}`);
  if (!page) return <Navigate to={appPagePath(name, firstPage.route)} replace />;
  return <MountedPage key={`${name} ${app.version ?? ''}`} app={app} page={page} />;
};
