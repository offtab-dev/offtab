import {
  PageHeader,
  SettingsCard,
  SettingsSection,
  SettingsSelect,
  SettingsToggle,
} from '@offtab/app-sdk';
import { Styles } from './styles.tsx';
import { TokenSettings } from './token-settings.tsx';
import { useResults } from './use-results.ts';
import { useSettings } from './use-settings.ts';
import type { Settings } from './use-settings.ts';

const INTERVALS = ['3', '5', '10', '15'].map((minutes) => ({
  value: minutes,
  label: `${minutes} minutes`,
}));

const SettingsPage = () => {
  const { settings, changeSettings } = useSettings();
  const connection = useResults();
  if (!settings) return null;

  const change = async (changes: Partial<Settings>) => {
    await changeSettings(changes);
    // The backend reads them when it checks.
    await connection.check();
  };

  return (
    <div className="flex max-w-190 flex-col gap-5 px-7 py-6">
      <Styles />
      <PageHeader title="Settings" />
      <TokenSettings {...connection} />
      <SettingsSection title="Checks">
        <SettingsCard>
          <SettingsSelect
            label="Check every"
            value={String(settings.minutesBetweenChecks)}
            options={INTERVALS}
            onChange={(minutes) => void change({ minutesBetweenChecks: Number(minutes) })}
          />
          <SettingsToggle
            label="Ready to merge alerts"
            isOn={settings.hasAlerts}
            onChange={(hasAlerts) => void change({ hasAlerts })}
          />
        </SettingsCard>
      </SettingsSection>
    </div>
  );
};

export default SettingsPage;
