import { Button, Input, SettingsRow, useNetwork } from '@offtab/app-sdk';
import { useId, useState } from 'react';
import type { SubmitEvent } from 'react';
import { findTowns, nameTown } from './find-towns.ts';
import type { Town } from './find-towns.ts';

const useTownSearch = () => {
  const { fetch } = useNetwork();
  const [towns, setTowns] = useState<readonly Town[]>([]);
  const [message, setMessage] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const search = async (name: string): Promise<void> => {
    setTowns([]);
    setMessage('');
    setIsSearching(true);
    try {
      const found = await findTowns(fetch, name);
      setTowns(found);
      if (found.length === 0) setMessage('No towns found');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    }
    setIsSearching(false);
  };
  return { towns, message, isSearching, search };
};

interface TownListProps {
  readonly towns: readonly Town[];
  readonly onChoose: (town: Town) => void;
}

const TownList = ({ towns, onChoose }: TownListProps) => (
  <ul aria-label="Towns found" className="w-full overflow-hidden rounded-md bg-control">
    {towns.map((town) => (
      <li key={`${String(town.latitude)},${String(town.longitude)}`}>
        <button
          type="button"
          onClick={() => {
            onChoose(town);
          }}
          className="block w-full px-3 py-2 text-left hover:bg-control-hover"
        >
          {nameTown(town)}
        </button>
      </li>
    ))}
  </ul>
);

const focus = (input: HTMLInputElement | null): void => {
  input?.focus();
};

interface TownSearchProps {
  /** Whether to go straight to the field, as when the user has just cleared the town. */
  readonly isFocused: boolean;
  readonly onChoose: (town: Town) => void;
}

const TownSearch = ({ isFocused, onChoose }: TownSearchProps) => {
  const id = useId();
  const [name, setName] = useState('');
  const { towns, message, isSearching, search } = useTownSearch();

  const submit = (event: SubmitEvent): void => {
    event.preventDefault();
    void search(name.trim());
  };
  return (
    <SettingsRow label="Town" description="None yet" htmlFor={id}>
      <form onSubmit={submit} className="flex gap-2">
        <Input
          id={id}
          value={name}
          autoComplete="off"
          ref={isFocused ? focus : undefined}
          onChange={(event) => {
            setName(event.target.value);
          }}
        />
        <Button type="submit" disabled={isSearching || name.trim() === ''}>
          Search
        </Button>
      </form>
      <p role="status" className="w-full text-xs text-muted empty:hidden">
        {message}
      </p>
      {towns.length > 0 && <TownList towns={towns} onChoose={onChoose} />}
    </SettingsRow>
  );
};

interface ChosenTownProps {
  readonly town: Town;
  readonly onClear: () => void;
}

const ChosenTown = ({ town, onClear }: ChosenTownProps) => (
  <SettingsRow label="Town">
    <span>{nameTown(town)}</span>
    <button
      type="button"
      aria-label="Clear town"
      title="Clear town"
      onClick={onClear}
      className="inline-flex size-8 items-center justify-center rounded-md text-muted hover:bg-control hover:text-text"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 stroke-current stroke-2">
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>
    </button>
  </SettingsRow>
);

interface TownSettingsProps {
  readonly town: Town | undefined;
  readonly onChoose: (town: Town) => void;
  readonly onClear: () => void;
}

/** The town, or a search for one. */
export const TownSettings = ({ town, onChoose, onClear }: TownSettingsProps) => {
  const [hasCleared, setHasCleared] = useState(false);

  const clear = (): void => {
    setHasCleared(true);
    onClear();
  };
  if (town) return <ChosenTown town={town} onClear={clear} />;
  return <TownSearch isFocused={hasCleared} onChoose={onChoose} />;
};
