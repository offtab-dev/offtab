import { SettingsSelect } from '@offtab/app-sdk';
import { useState } from 'react';
import { SANDBOX_LEVELS } from '../../../shared/sandbox-level';
import type { SandboxLevel } from '../../../shared/sandbox-level';

const LABELS: Readonly<Record<SandboxLevel, string>> = {
  auto: 'Auto',
  strict: 'Strict',
  off: 'Off',
};
const DESCRIPTIONS: Readonly<Record<SandboxLevel, string>> = {
  auto: "Hides some saved credentials from apps' programs.",
  strict: 'Also hides SSH, AWS, Kubernetes and GitHub logins. Some apps may stop working.',
  off: "Apps' programs can read all your files.",
};
const OPTIONS = SANDBOX_LEVELS.map((level) => ({ value: level, label: LABELS[level] }));

export interface SandboxStatus {
  readonly isAvailable: boolean;
  readonly level: SandboxLevel;
}

export const SandboxSelect = ({ saved }: { readonly saved: SandboxStatus }) => {
  const [level, setLevel] = useState(saved.level);
  const [hasChanged, setHasChanged] = useState(false);

  const change = (value: string): void => {
    const chosen = SANDBOX_LEVELS.find((each) => each === value) ?? level;
    setLevel(chosen);
    setHasChanged(true);
    void window.offtab.invoke('sandbox.setLevel', { level: chosen });
  };

  if (!saved.isAvailable) {
    return (
      <SettingsSelect
        label="Sandbox"
        description="Not available on this computer."
        value="off"
        options={OPTIONS}
        disabled
        onChange={change}
      />
    );
  }
  return (
    <SettingsSelect
      label="Sandbox"
      description={
        <>
          {DESCRIPTIONS[level]}
          {hasChanged && (
            <span className="block">Programs that are running keep the old level.</span>
          )}
        </>
      }
      value={level}
      options={OPTIONS}
      onChange={change}
    />
  );
};
