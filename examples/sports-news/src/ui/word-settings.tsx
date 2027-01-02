import { Button, Input, SettingsRow } from '@offtab/app-sdk';
import { useId, useState } from 'react';
import type { SubmitEvent } from 'react';
import { isSameWord, isSearchable } from '../shared/find-word.ts';

/** These match `configSchema` in `app.json`. */
const MAX_WORDS = 20;
const MAX_LENGTH = 40;

interface WordTagProps {
  readonly word: string;
  readonly onRemove: () => void;
}

const WordTag = ({ word, onRemove }: WordTagProps) => (
  <li className="flex items-center rounded-md bg-control pl-3 font-semibold">
    {word}
    <button
      type="button"
      aria-label={`Remove ${word}`}
      onClick={onRemove}
      className="inline-flex size-8 items-center justify-center rounded-md text-muted hover:text-text"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5 stroke-current stroke-2">
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>
    </button>
  </li>
);

interface WordSettingsProps {
  readonly words: readonly string[];
  readonly onChange: (words: readonly string[]) => void;
}

const WordList = ({ words, onChange }: WordSettingsProps) => (
  <ul aria-label="Your words" className="flex w-full flex-wrap gap-2">
    {words.map((word) => (
      <WordTag
        key={word}
        word={word}
        onRemove={() => {
          onChange(words.filter((other) => other !== word));
        }}
      />
    ))}
  </ul>
);

const describeWords = (count: number): string => {
  if (count === 0) return 'Optional. Without any, you get every story.';
  if (count >= MAX_WORDS) return 'Remove one to add another.';
  return 'Looks in headlines and summaries.';
};

/** The words, and a field to add one. */
export const WordSettings = ({ words, onChange }: WordSettingsProps) => {
  const id = useId();
  const [draft, setDraft] = useState('');
  const isFull = words.length >= MAX_WORDS;

  const add = (event: SubmitEvent): void => {
    event.preventDefault();
    const word = draft.trim();
    setDraft('');
    if (!words.some((other) => isSameWord(other, word))) onChange([...words, word]);
  };
  return (
    <SettingsRow label="Words to look for" description={describeWords(words.length)} htmlFor={id}>
      <form onSubmit={add} className="flex gap-2">
        <Input
          id={id}
          value={draft}
          maxLength={MAX_LENGTH}
          disabled={isFull}
          autoComplete="off"
          onChange={(event) => {
            setDraft(event.target.value);
          }}
        />
        <Button type="submit" disabled={!isSearchable(draft)}>
          Add
        </Button>
      </form>
      {words.length > 0 && <WordList words={words} onChange={onChange} />}
    </SettingsRow>
  );
};
