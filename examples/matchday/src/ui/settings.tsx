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
import { useState } from 'react';
import { Styles } from './styles.tsx';
import { TeamSelect } from './team-select.tsx';
import { useSettings } from './use-settings.ts';
import type { Settings } from './use-settings.ts';

const SOURCES = [
  { value: 'fpl', label: 'Fantasy Premier League' },
  { value: 'demo', label: 'Demo match' },
];

const ALERTS = [
  { name: 'kickOff', label: 'Kick-off' },
  { name: 'goals', label: 'Goals' },
  { name: 'fullTime', label: 'Full time' },
] as const;

interface AlertsProps {
  readonly settings: Settings;
  readonly onChange: (changes: Partial<Settings>) => void;
}

const Alerts = ({ settings, onChange }: AlertsProps) => (
  <SettingsSection title="Alerts">
    <SettingsCard>
      <SettingsToggle
        label="Starting soon"
        isOn={settings.startingSoon}
        onChange={(startingSoon) => {
          onChange({ startingSoon });
        }}
      />
      <SettingsInput
        label="Minutes before kick-off"
        description="From 5 to 60."
        type="number"
        required
        min={5}
        max={60}
        disabled={!settings.startingSoon}
        value={String(settings.minutesBefore)}
        onChange={(minutes) => {
          onChange({ minutesBefore: Number(minutes) });
        }}
      />
      {ALERTS.map(({ name, label }) => (
        <SettingsToggle
          key={name}
          label={label}
          isOn={settings[name]}
          onChange={(isOn) => {
            onChange({ [name]: isOn });
          }}
        />
      ))}
    </SettingsCard>
  </SettingsSection>
);

const Header = () => {
  const navigate = useNavigate();
  const goBack = (): void => {
    navigate('/');
  };
  return <PageHeader title="Settings" actions={<Button onClick={goBack}>Back</Button>} />;
};

const SettingsPage = () => {
  const { settings, changeSettings } = useSettings();
  /** Goes up once a new source is saved, to load its teams. */
  const [sourceChanges, setSourceChanges] = useState(0);
  if (!settings) return null;

  const changeSource = async (source: string) => {
    await changeSettings({ source: source === 'demo' ? 'demo' : 'fpl' });
    setSourceChanges((count) => count + 1);
  };

  return (
    <div className="flex max-w-190 flex-col gap-5 px-7 pt-2 pb-7">
      <Styles />
      <Header />
      <SettingsSection title="Matches">
        <SettingsCard>
          <TeamSelect
            key={sourceChanges}
            team={settings.team}
            onChange={(team) => void changeSettings({ team })}
          />
          <SettingsSelect
            label="Source"
            description={
              settings.source === 'demo' ? 'Replays one match in about 10 minutes.' : undefined
            }
            value={settings.source}
            options={SOURCES}
            onChange={(source) => void changeSource(source)}
          />
        </SettingsCard>
      </SettingsSection>
      <Alerts settings={settings} onChange={(changes) => void changeSettings(changes)} />
    </div>
  );
};

export default SettingsPage;
