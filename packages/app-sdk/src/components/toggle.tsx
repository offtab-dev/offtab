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
    className={`relative h-4.5 w-8 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
      isOn ? 'bg-accent' : 'bg-line'
    }`}
  >
    <span
      className={`absolute top-0.5 left-0.5 size-3.5 rounded-full bg-knob shadow-sm transition-transform ${
        isOn ? 'translate-x-3.5' : ''
      }`}
    />
  </button>
);
