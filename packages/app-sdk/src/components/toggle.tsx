export interface ToggleProps {
  /** Says what it turns on, for screen readers. It isn't shown. */
  readonly label: string;
  readonly isOn: boolean;
  readonly onChange: (isOn: boolean) => void;
  readonly disabled?: boolean;
}

/** An on/off switch. */
export const Toggle = ({ label, isOn, onChange, disabled = false }: ToggleProps) => (
  <button
    type="button"
    role="switch"
    aria-checked={isOn}
    aria-label={label}
    disabled={disabled}
    onClick={() => {
      onChange(!isOn);
    }}
    className={`relative h-5 w-9 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
      isOn
        ? 'bg-accent'
        : 'bg-[color-mix(in_srgb,var(--offtab-color-muted)_50%,var(--offtab-color-panel))]'
    }`}
  >
    <span
      className={`absolute top-0.5 left-0.5 size-4 rounded-full bg-knob transition-transform ${
        isOn ? 'translate-x-4' : ''
      }`}
    />
  </button>
);
