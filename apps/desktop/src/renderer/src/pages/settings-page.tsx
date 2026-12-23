import { useAppInfo } from '../use-app-info';
import { PlaceholderPage } from './placeholder-page';

export const SettingsPage = () => {
  const info = useAppInfo();

  return (
    <PlaceholderPage title="Settings">
      Settings arrive in feature 08.
      {info && ` You're running ${info.name} ${info.version} on ${info.platform}.`}
    </PlaceholderPage>
  );
};
