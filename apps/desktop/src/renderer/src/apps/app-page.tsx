import { Navigate, useParams } from 'react-router';
import { PlaceholderPage } from '../pages/placeholder-page';
import { useAppsStore } from './apps-store';

/** One app's page. Goes back to Manage apps if the app is turned off or removed. */
export const AppPage = () => {
  const { name } = useParams();
  const app = useAppsStore((state) => state.apps?.find((each) => each.name === name));
  if (app?.state !== 'enabled') return <Navigate to="/apps" replace />;
  return <PlaceholderPage title={app.displayName}>App pages arrive in feature 03.</PlaceholderPage>;
};
