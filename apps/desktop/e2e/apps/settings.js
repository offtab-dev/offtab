import { SettingsCard, SettingsInput, SettingsSecret } from '@offtab/app-sdk';
import { createElement, useState } from 'react';

/** Shows what each field gave the app. */
const SettingsPage = () => {
  const [minutes, setMinutes] = useState('10');
  return createElement(
    SettingsCard,
    null,
    createElement(SettingsInput, {
      label: 'Minutes',
      description: `Saved as ${minutes}`,
      type: 'number',
      min: 2,
      value: minutes,
      onChange: setMinutes,
    }),
    createElement(SettingsSecret, { label: 'Token', secretKey: 'token' }),
  );
};

export default SettingsPage;
