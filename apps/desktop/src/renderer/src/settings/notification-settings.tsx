import { SettingsCard, SettingsSection, SettingsSelect, SettingsToggle } from '@offtab/app-sdk';
import { useState } from 'react';
import { HISTORY_COUNTS, HISTORY_DAYS } from '../../../shared/notification-limits';
import type { NotificationLimits } from '../../../shared/notification-limits';
import { useDoNotDisturbStore } from '../notifications/do-not-disturb-store';

const DAY_OPTIONS = HISTORY_DAYS.map((days) => ({
  value: String(days),
  label: `${String(days)} days`,
}));
const COUNT_OPTIONS = HISTORY_COUNTS.map((count) => ({
  value: String(count),
  label: count.toLocaleString('en-GB'),
}));

interface NotificationSettingsProps {
  readonly savedLimits: NotificationLimits;
}

export const NotificationSettings = ({ savedLimits }: NotificationSettingsProps) => {
  const { isOn, setOn } = useDoNotDisturbStore();
  const [limits, setLimits] = useState(savedLimits);

  const change = (changes: Partial<NotificationLimits>): void => {
    const updated = { ...limits, ...changes };
    setLimits(updated);
    void window.offtab.invoke('notifications.setLimits', updated);
  };

  return (
    <SettingsSection title="Notifications">
      <SettingsCard>
        <SettingsToggle
          label="Do not disturb"
          description="Stops pop-ups. Notifications still arrive in the panel."
          isOn={isOn}
          onChange={setOn}
        />
        <SettingsSelect
          label="Keep history for"
          description="Older notifications are deleted."
          value={String(limits.days)}
          options={DAY_OPTIONS}
          onChange={(value) => {
            change({ days: HISTORY_DAYS.find((days) => String(days) === value) ?? limits.days });
          }}
        />
        <SettingsSelect
          label="Maximum kept"
          value={String(limits.count)}
          options={COUNT_OPTIONS}
          onChange={(value) => {
            change({
              count: HISTORY_COUNTS.find((count) => String(count) === value) ?? limits.count,
            });
          }}
        />
      </SettingsCard>
    </SettingsSection>
  );
};
