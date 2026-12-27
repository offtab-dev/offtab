import { useId, useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { Input } from './input.tsx';
import { descriptionIdOf, SettingsRow } from './settings-row.tsx';

type NativeProps = Pick<
  ComponentProps<'input'>,
  'type' | 'placeholder' | 'required' | 'min' | 'max' | 'step' | 'disabled'
>;

export interface SettingsInputProps extends NativeProps {
  readonly label: string;
  readonly description?: ReactNode;
  readonly value: string;
  /**
   * Called when the user presses Enter or leaves the field, if the text is different. Not called
   * with text that breaks a rule, such as `min`. The row then says what's wrong.
   */
  readonly onChange: (value: string) => void;
}

/** What's in the field until the user has finished. It starts again when `value` changes. */
const useDraft = (value: string, onChange: (value: string) => void) => {
  const [draft, setDraft] = useState(value);
  const [lastValue, setLastValue] = useState(value);
  const [problem, setProblem] = useState('');

  if (value !== lastValue) {
    setLastValue(value);
    setDraft(value);
    setProblem('');
  }

  const finish = (input: HTMLInputElement): void => {
    setProblem(input.validationMessage);
    if (input.validity.valid && draft !== value) onChange(draft);
  };
  return { draft, problem, setDraft, finish };
};

/** A setting to type. */
export const SettingsInput = ({
  label,
  description,
  value,
  onChange,
  ...props
}: SettingsInputProps) => {
  const id = useId();
  const { draft, problem, setDraft, finish } = useDraft(value, onChange);
  const help = problem === '' ? description : <span className="text-danger">{problem}</span>;
  return (
    <SettingsRow label={label} description={help} htmlFor={id}>
      <Input
        {...props}
        id={id}
        aria-invalid={problem !== ''}
        aria-describedby={help === undefined ? undefined : descriptionIdOf(id)}
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
        }}
        onBlur={(event) => {
          finish(event.currentTarget);
        }}
        onKeyDown={(event) => {
          // Enter also picks a word in Chinese or Japanese typing.
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) finish(event.currentTarget);
        }}
      />
    </SettingsRow>
  );
};
