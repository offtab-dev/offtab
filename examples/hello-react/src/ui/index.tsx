import {
  Button,
  Card,
  PageHeader,
  useAppInfo,
  useNavBadge,
  useNavigate,
  useTheme,
} from '@offtab/app-sdk';
import { useState } from 'react';
import { Styles } from './styles.tsx';
import { useNotify } from './use-notify.ts';
import { useSettings } from './use-settings.ts';
import type { Settings } from './use-settings.ts';

const titleFor = ({ greeting, name }: Settings): string =>
  name === '' ? greeting : `${greeting}, ${name}`;

const SettingsButton = () => {
  const navigate = useNavigate();
  const openSettings = (): void => {
    navigate('/settings');
  };
  return <Button onClick={openSettings}>Settings</Button>;
};

const HelloPage = () => {
  const { displayName } = useAppInfo();
  const theme = useTheme();
  const notify = useNotify();
  const { settings } = useSettings();
  const [count, setCount] = useState(0);
  useNavBadge(settings?.isCountShown ? count : 0);
  if (!settings) return null;

  return (
    <div className="flex flex-col gap-5 px-7 pt-2 pb-7">
      <Styles />
      <PageHeader title={displayName} actions={<SettingsButton />}>
        Offtab is using its {theme} theme.
      </PageHeader>
      <Card className="flex items-center gap-3">
        <Button
          variant="primary"
          onClick={() => {
            setCount(count + 1);
          }}
        >
          Say hello
        </Button>
        <Button
          onClick={() =>
            void notify({ title: titleFor(settings), body: `Hellos so far: ${String(count)}` })
          }
        >
          Notify me
        </Button>
        <p className="text-muted">Hellos so far: {count}</p>
      </Card>
    </div>
  );
};

export default HelloPage;
