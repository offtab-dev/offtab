interface SwitchProps {
  readonly label: string;
  readonly isOn: boolean;
  readonly isDisabled: boolean;
  readonly onChange: (isOn: boolean) => void;
}

export const Switch = ({ label, isOn, isDisabled, onChange }: SwitchProps) => (
  <button
    type="button"
    role="switch"
    aria-checked={isOn}
    aria-label={label}
    disabled={isDisabled}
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
