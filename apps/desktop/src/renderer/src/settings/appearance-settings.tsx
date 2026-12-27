import { SettingsCard, SettingsRow, SettingsSection, SettingsSelect } from '@offtab/app-sdk';
import { useSidebarStore } from '../shell/sidebar-store';
import { ThemePicker } from './theme-picker';

const SIDEBAR_OPTIONS = [
  { value: 'expanded', label: 'Expanded' },
  { value: 'collapsed', label: 'Collapsed' },
];

export const AppearanceSettings = () => {
  const { isCollapsed, setCollapsed } = useSidebarStore();
  return (
    <SettingsSection title="Appearance">
      <SettingsCard>
        <SettingsRow label="Theme">
          <ThemePicker />
        </SettingsRow>
        <SettingsSelect
          label="Sidebar"
          value={isCollapsed ? 'collapsed' : 'expanded'}
          options={SIDEBAR_OPTIONS}
          onChange={(value) => {
            setCollapsed(value === 'collapsed');
          }}
        />
      </SettingsCard>
    </SettingsSection>
  );
};
