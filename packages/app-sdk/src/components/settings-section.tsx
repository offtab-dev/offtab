import { useId } from 'react';
import type { ReactNode } from 'react';

export interface SettingsSectionProps {
  readonly title: string;
  /** Usually one `SettingsCard`. */
  readonly children: ReactNode;
}

/** A heading with settings under it. */
export const SettingsSection = ({ title, children }: SettingsSectionProps) => {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2 id={id} className="m-0 font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
};
