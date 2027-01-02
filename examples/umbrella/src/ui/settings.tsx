import {
  Button,
  PageHeader,
  SettingsCard,
  SettingsSection,
  SettingsSelect,
  SettingsToggle,
  useNavigate,
} from '@offtab/app-sdk';
import { Styles } from './styles.tsx';
import { TownSettings } from './town-settings.tsx';
import { checkNow } from './umbrella-api.ts';
import { useSettings } from './use-settings.ts';
import type { Settings } from './use-settings.ts';

const TIMES = [
  { value: '1', label: '1 hour before' },
  { value: '2', label: '2 hours before' },
  { value: '3', label: '3 hours before' },
];

const Header = () => {
  const navigate = useNavigate();
  const goBack = (): void => {
    navigate('/');
  };
  return <PageHeader title="Settings" actions={<Button onClick={goBack}>Back</Button>} />;
};

interface AlertSettingsProps {
  readonly settings: Settings;
  readonly onSave: (settings: Settings) => void;
}

const AlertSettings = ({ settings, onSave }: AlertSettingsProps) => (
  <SettingsSection title="Alerts">
    <SettingsCard>
      <SettingsToggle
        label="Tell me about rain"
        description="Once for each spell of rain."
        isOn={settings.hasAlerts}
        onChange={(hasAlerts) => {
          onSave({ ...settings, hasAlerts });
        }}
      />
      <SettingsSelect
        label="How early"
        value={String(settings.hoursBefore)}
        options={TIMES}
        onChange={(hours) => {
          onSave({ ...settings, hoursBefore: Number(hours) });
        }}
      />
    </SettingsCard>
  </SettingsSection>
);

const SettingsPage = () => {
  const { settings, saveSettings } = useSettings();
  if (!settings) return null;

  const { place, ...others } = settings;

  const save = async (changed: Settings): Promise<void> => {
    await saveSettings(changed);
    try {
      // The backend reads them when it checks.
      await checkNow();
    } catch {
      // The other page says what's wrong.
    }
  };

  return (
    <div className="flex max-w-190 flex-col gap-5 px-7 pt-2 pb-7">
      <Styles />
      <Header />
      <SettingsSection title="Place">
        <SettingsCard>
          <TownSettings
            town={place}
            onChoose={(town) => void save({ ...others, place: town })}
            onClear={() => void save(others)}
          />
        </SettingsCard>
      </SettingsSection>
      <AlertSettings settings={settings} onSave={(changed) => void save(changed)} />
    </div>
  );
};

export default SettingsPage;
