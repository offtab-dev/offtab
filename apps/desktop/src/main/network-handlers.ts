import { OfftabError } from '../shared/errors';
import type { AppCatalogue } from './app-catalogue';
import type { AppFetch } from './app-fetch';
import type { IpcDispatcher } from './ipc-dispatcher';

interface NetworkDeps {
  readonly appFetch: AppFetch;
  readonly catalogue: Pick<AppCatalogue, 'findEnabledPath'>;
}

/** For apps' pages, which say which app they are. */
export const handleNetwork = (
  dispatcher: IpcDispatcher,
  { appFetch, catalogue }: NetworkDeps,
): void => {
  dispatcher.handle('network.fetch', async ({ name, request }) => {
    if (catalogue.findEnabledPath(name) === undefined) {
      throw new OfftabError('APP_UNAVAILABLE', "That app isn't on.");
    }
    return appFetch(name, request);
  });
};
