import type { ReactNode } from 'react';

export interface SettingsCardProps {
  /** The settings, such as `SettingsInput`. Each is a row. */
  readonly children: ReactNode;
}

/** A bordered panel with a line between each setting. */
export const SettingsCard = ({ children }: SettingsCardProps) => (
  <div className="rounded-lg border border-line bg-panel">{children}</div>
);
