import { useStorage } from '@offtab/app-sdk';
import { useCallback, useState } from 'react';
import type { Note } from './notes.ts';
import { useLoaded } from './use-loaded.ts';

const KEY = 'notes';

/** The notes, saved after each change. `notes` is `undefined` until Offtab has read them. */
export const useNotes = () => {
  const { getData, setData } = useStorage();
  const load = useCallback(async () => ((await getData(KEY)) ?? []) as readonly Note[], [getData]);
  const [notes, setNotes] = useLoaded(load);
  const [hasProblem, setHasProblem] = useState(false);

  const saveNotes = async (changed: readonly Note[]) => {
    setNotes(changed);
    try {
      await setData(KEY, changed);
      setHasProblem(false);
    } catch {
      setHasProblem(true);
    }
  };
  return { notes, saveNotes, hasProblem };
};
