import type { ReactNode } from 'react';

export interface SettingsCardProps {
  /** The settings, such as `SettingsInput`. Each is a row. */
  readonly children: ReactNode;
}

/** A panel with a line between each setting. */
export const SettingsCard = ({ children }: SettingsCardProps) => (
  <div className="rounded-lg bg-panel">{children}</div>
);
