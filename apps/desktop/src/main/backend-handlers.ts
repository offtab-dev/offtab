import { OfftabError } from '../shared/errors';
import type { AppBackends } from './app-backends';
import type { AppCatalogue } from './app-catalogue';
import { readLogTail } from './app-log-reader';
import type { IpcDispatcher } from './ipc-dispatcher';
import type { Sandbox } from './sandbox';

interface BackendHandlersDeps {
  readonly appBackends: AppBackends;
  readonly catalogue: Pick<AppCatalogue, 'list'>;
  readonly logFileOf: (appName: string) => string;
  readonly sandbox: Pick<Sandbox, 'isAvailable'>;
}

export const handleBackends = (
  dispatcher: IpcDispatcher,
  { appBackends, catalogue, logFileOf, sandbox }: BackendHandlersDeps,
): void => {
  dispatcher.handle('backends.getStatuses', () => ({
    statuses: Object.fromEntries(appBackends.statuses()),
  }));
  dispatcher.handle('backends.start', ({ name }) => {
    appBackends.start(name);
  });
  dispatcher.handle('backends.stop', ({ name }) => appBackends.stop(name));
  dispatcher.handle('backends.restart', ({ name }) => {
    appBackends.restart(name);
  });
  dispatcher.handle('sandbox.getStatus', async () => ({
    isAvailable: await sandbox.isAvailable(),
  }));
  dispatcher.handle('apps.getLog', ({ name, knownStamp }) => {
    // Only a known app's name may become part of a path.
    if (!catalogue.list().some((app) => app.name === name)) {
      throw new OfftabError('APP_UNAVAILABLE', 'That app has gone.');
    }
    return readLogTail(logFileOf(name), knownStamp);
  });
};
