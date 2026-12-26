import {
  Button,
  Card,
  PageHeader,
  useAppInfo,
  useNavBadge,
  useNotifications,
  useTheme,
} from '@offtab/app-sdk';
import { useState } from 'react';
import './index.css';

const STYLES = new URL(/* @vite-ignore */ 'index.css', import.meta.url).href;

const HelloPage = () => {
  const { displayName } = useAppInfo();
  const theme = useTheme();
  const { notify } = useNotifications();
  const [count, setCount] = useState(0);
  useNavBadge(count);

  return (
    <div className="flex flex-col gap-5 px-7 py-6">
      <link rel="stylesheet" href={STYLES} precedence="default" />
      <PageHeader title={displayName}>Offtab is using its {theme} theme.</PageHeader>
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
          onClick={() => void notify({ title: 'Hello', body: `Hellos so far: ${String(count)}` })}
        >
          Notify me
        </Button>
        <p className="text-muted">Hellos so far: {count}</p>
      </Card>
    </div>
  );
};

export default HelloPage;
