import { useId } from 'react';
import type { ReactNode } from 'react';
import { descriptionIdOf, SettingsRow } from './settings-row.tsx';

export interface SettingsOption {
  readonly value: string;
  readonly label: string;
}

export interface SettingsSelectProps {
  readonly label: string;
  readonly description?: ReactNode;
  /** The `value` of the chosen option. */
  readonly value: string;
  readonly options: readonly SettingsOption[];
  readonly onChange: (value: string) => void;
  readonly disabled?: boolean;
}

/** A setting with a list to choose from. */
export const SettingsSelect = ({
  label,
  description,
  value,
  options,
  onChange,
  disabled = false,
}: SettingsSelectProps) => {
  const id = useId();
  return (
    <SettingsRow label={label} description={description} htmlFor={id}>
      <select
        id={id}
        aria-describedby={description === undefined ? undefined : descriptionIdOf(id)}
        value={value}
        disabled={disabled}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className="h-7.5 min-w-0 rounded-md border border-line bg-bg px-2 disabled:opacity-60"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </SettingsRow>
  );
};
