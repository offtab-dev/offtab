import { PageHeader, SettingsCard, SettingsRow, SettingsSection } from '@offtab/app-sdk';
import { useLoaderData } from 'react-router';
import { AppearanceSettings } from './appearance-settings';
import { FolderSettings } from './folder-settings';
import { NotificationSettings } from './notification-settings';

export const settingsLoader = async () => {
  const [info, limits, dataFolder, sandbox] = await Promise.all([
    window.offtab.invoke('app.getInfo'),
    window.offtab.invoke('notifications.getLimits'),
    window.offtab.invoke('dataFolder.getPath'),
    window.offtab.invoke('sandbox.getStatus'),
  ]);
  return { info, limits, dataFolder: dataFolder.path, sandbox };
};

/** Offtab's own settings. Each app has its own page for its settings. */
export const SettingsPage = () => {
  const { info, limits, dataFolder, sandbox } = useLoaderData<typeof settingsLoader>();

  return (
    <div className="flex max-w-190 flex-col gap-5 px-7 pt-2 pb-7">
      <PageHeader title="Settings" />
      <AppearanceSettings />
      <NotificationSettings savedLimits={limits} />
      <FolderSettings dataFolder={dataFolder} sandbox={sandbox} />
      <SettingsSection title="About">
        <SettingsCard>
          <SettingsRow label={`${info.name} ${info.version}`} />
        </SettingsCard>
      </SettingsSection>
    </div>
  );
};
