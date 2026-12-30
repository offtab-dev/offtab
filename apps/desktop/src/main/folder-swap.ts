import { existsSync } from 'node:fs';
import { rename, rm } from 'node:fs/promises';

/** A folder to replace, the new one, and where the old one waits until that's done. */
export interface FolderSwap {
  readonly current: string;
  readonly staged: string;
  readonly previous: string;
}

export const removeFolder = (folder: string): Promise<void> =>
  rm(folder, { recursive: true, force: true });

/** Puts back the old folder if `swapIn` didn't finish. */
export const restorePrevious = async ({ current, previous }: FolderSwap): Promise<void> => {
  if (!existsSync(current) && existsSync(previous)) await rename(previous, current);
};

/** Replaces a folder with the new one, if there is one. If that or `finish` fails, the old one stays. */
export const swapIn = async (
  folders: FolderSwap,
  finish: () => Promise<void> = () => Promise.resolve(),
): Promise<void> => {
  const { current, staged, previous } = folders;
  await removeFolder(previous);
  if (existsSync(current)) await rename(current, previous);
  try {
    if (existsSync(staged)) await rename(staged, current);
    await finish();
  } catch (error) {
    await removeFolder(current);
    await restorePrevious(folders);
    throw error;
  }
  await removeFolder(previous);
};
