import {
  Button,
  PageHeader,
  SettingsCard,
  SettingsInput,
  SettingsSection,
  SettingsSelect,
  SettingsToggle,
  useNavigate,
} from '@offtab/app-sdk';
import { Styles } from './styles.tsx';
import { useSettings } from './use-settings.ts';

const GREETINGS = ['Hello', 'Hi', 'Hey'].map((greeting) => ({ value: greeting, label: greeting }));

const Header = () => {
  const navigate = useNavigate();
  const goBack = (): void => {
    navigate('/');
  };
  return <PageHeader title="Settings" actions={<Button onClick={goBack}>Back</Button>} />;
};

const SettingsPage = () => {
  const { settings, changeSettings } = useSettings();
  if (!settings) return null;

  return (
    <div className="flex max-w-190 flex-col gap-5 px-7 pt-2 pb-7">
      <Styles />
      <Header />
      <SettingsSection title="Notifications">
        <SettingsCard>
          <SettingsSelect
            label="Greeting"
            value={settings.greeting}
            options={GREETINGS}
            onChange={(greeting) => void changeSettings({ greeting })}
          />
          <SettingsInput
            label="Your name"
            description="Added after the greeting."
            value={settings.name}
            onChange={(name) => void changeSettings({ name })}
          />
        </SettingsCard>
      </SettingsSection>
      <SettingsSection title="Sidebar">
        <SettingsCard>
          <SettingsToggle
            label="Show the count"
            isOn={settings.isCountShown}
            onChange={(isCountShown) => void changeSettings({ isCountShown })}
          />
        </SettingsCard>
      </SettingsSection>
    </div>
  );
};

export default SettingsPage;
