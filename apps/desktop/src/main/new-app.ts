import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '@offtab/create-app/create-app';
import { OfftabError } from '../shared/errors';
import { findNameProblem, toAppName } from '../shared/new-app-name';
import type { AppCatalogue } from './app-catalogue';
import { shortenHome } from './apps-directory';
import type { AppsDirectory } from './apps-directory';
import { createTurns } from './turns';

interface NewAppDeps {
  readonly appsDirectory: Pick<AppsDirectory, 'getStatus'>;
  readonly catalogue: Pick<AppCatalogue, 'list' | 'refresh'>;
  /** The starter template's folder. */
  readonly template: string;
}

export interface NewApp {
  readonly name: string;
  /** The app's folder, for display. */
  readonly location: string;
}

/** Makes an app from what the user typed as its name. */
export type AddApp = (displayName: string) => Promise<NewApp>;

const findDirectory = async (appsDirectory: NewAppDeps['appsDirectory']): Promise<string> => {
  const { state, path } = await appsDirectory.getStatus();
  if (state === 'ready') return path;
  throw new OfftabError('APPS_DIRECTORY_MISSING', "Offtab can't find your apps folder.");
};

const checkFree = (name: string, folder: string, { catalogue }: NewAppDeps): void => {
  // This includes apps whose folder has gone. A new one would get their approval, and skip the review.
  if (catalogue.list().some((app) => app.name === name)) {
    throw new OfftabError('APP_NAME_TAKEN', `You already have an app called ${name}.`);
  }
  if (!existsSync(folder)) return;
  throw new OfftabError('APP_NAME_TAKEN', `Your apps folder already has a folder called ${name}.`);
};

/** Makes new apps from the starter template. They're off until the user reviews them. */
export const createAddApp = (deps: NewAppDeps): AddApp => {
  const { appsDirectory, catalogue, template } = deps;
  const inTurn = createTurns();

  const add = async (name: string, displayName: string): Promise<NewApp> => {
    const directory = await findDirectory(appsDirectory);
    const folder = join(directory, name);
    await catalogue.refresh();
    checkFree(name, folder, deps);
    try {
      await createApp(name, directory, { displayName, template });
    } catch (cause) {
      const message = "Offtab couldn't make the app. Check that it can write in your apps folder.";
      throw new OfftabError('APP_NOT_CREATED', message, { cause });
    }
    await catalogue.refresh();
    return { name, location: shortenHome(folder, homedir()) };
  };

  return async (typed) => {
    const displayName = typed.trim();
    const name = toAppName(displayName);
    const problem = findNameProblem(name);
    if (problem !== undefined) throw new OfftabError('APP_NAME_INVALID', problem);
    return inTurn(name, () => add(name, displayName));
  };
};
