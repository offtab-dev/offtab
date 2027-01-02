import {
  Button,
  PageHeader,
  SettingsCard,
  SettingsSection,
  SettingsToggle,
  useNavigate,
} from '@offtab/app-sdk';
import type { Settings } from '../shared/settings.ts';
import { SPORTS } from '../shared/sports.ts';
import type { Sport } from '../shared/sports.ts';
import { checkNow } from './sports-news-api.ts';
import { Styles } from './styles.tsx';
import { useSettings } from './use-settings.ts';
import { WordSettings } from './word-settings.tsx';

const Header = () => {
  const navigate = useNavigate();
  const goBack = (): void => {
    navigate('/');
  };
  return <PageHeader title="Settings" actions={<Button onClick={goBack}>Back</Button>} />;
};

interface SportSettingsProps {
  readonly sports: readonly Sport[];
  readonly onChange: (sports: readonly Sport[]) => void;
}

const SportSettings = ({ sports, onChange }: SportSettingsProps) => (
  <SettingsCard>
    {SPORTS.map(({ id, label }) => (
      <SettingsToggle
        key={id}
        label={label}
        isOn={sports.includes(id)}
        onChange={(isOn) => {
          const others = sports.filter((sport) => sport !== id);
          onChange(isOn ? [...others, id] : others);
        }}
      />
    ))}
  </SettingsCard>
);

const SettingsPage = () => {
  const { settings, saveSettings } = useSettings();
  if (!settings) return null;

  const change = async (changes: Partial<Settings>): Promise<void> => {
    await saveSettings({ ...settings, ...changes });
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
      <SettingsSection title="Sports">
        <SportSettings sports={settings.sports} onChange={(sports) => void change({ sports })} />
      </SettingsSection>
      <SettingsSection title="Words">
        <SettingsCard>
          <WordSettings words={settings.words} onChange={(words) => void change({ words })} />
        </SettingsCard>
      </SettingsSection>
      <SettingsSection title="Alerts">
        <SettingsCard>
          <SettingsToggle
            label="Tell me about new stories"
            description="Once for each story."
            isOn={settings.hasAlerts}
            onChange={(hasAlerts) => void change({ hasAlerts })}
          />
        </SettingsCard>
      </SettingsSection>
    </div>
  );
};

export default SettingsPage;
