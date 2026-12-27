import type { ReactNode } from 'react';
import { SettingsRow } from './settings-row.tsx';
import { Toggle } from './toggle.tsx';
import type { ToggleProps } from './toggle.tsx';

export interface SettingsToggleProps extends ToggleProps {
  /** Shown beside the switch. */
  readonly label: string;
  readonly description?: ReactNode;
}

/** A setting that's on or off. */
export const SettingsToggle = ({ description, ...props }: SettingsToggleProps) => (
  <SettingsRow label={props.label} description={description}>
    <Toggle {...props} />
  </SettingsRow>
);
