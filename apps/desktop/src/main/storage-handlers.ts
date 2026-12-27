import { OfftabError } from '../shared/errors';
import type { AppCatalogue } from './app-catalogue';
import type { AppSecrets } from './app-secrets';
import type { AppStorage } from './app-storage';
import type { IpcDispatcher } from './ipc-dispatcher';

type CheckName = (name: string) => void;

const handleConfigAndData = (
  dispatcher: IpcDispatcher,
  storage: AppStorage,
  checkIsOn: CheckName,
): void => {
  dispatcher.handle('storage.getConfig', async ({ name }) => {
    checkIsOn(name);
    return storage.getConfig(name);
  });
  dispatcher.handle('storage.setConfig', async ({ name, config }) => {
    checkIsOn(name);
    await storage.setConfig(name, config);
  });
  dispatcher.handle('storage.getData', async ({ name, key }) => {
    checkIsOn(name);
    return storage.getData(name, key);
  });
  dispatcher.handle('storage.setData', async ({ name, key, value }) => {
    checkIsOn(name);
    await storage.setData(name, key, value);
  });
  dispatcher.handle('storage.deleteData', async ({ name, key }) => {
    checkIsOn(name);
    await storage.deleteData(name, key);
  });
};

/** Pages can't read secrets. They share one window, so they could read each other's. */
const handleSecrets = (
  dispatcher: IpcDispatcher,
  secrets: AppSecrets,
  checkIsOn: CheckName,
): void => {
  dispatcher.handle('secrets.has', async ({ name, key }) => {
    checkIsOn(name);
    return secrets.has(name, key);
  });
  dispatcher.handle('secrets.set', async ({ name, key, value }) => {
    checkIsOn(name);
    await secrets.set(name, key, value);
  });
  dispatcher.handle('secrets.delete', async ({ name, key }) => {
    checkIsOn(name);
    await secrets.remove(name, key);
  });
};

interface StorageDeps {
  readonly storage: AppStorage;
  readonly secrets: AppSecrets;
  readonly catalogue: Pick<AppCatalogue, 'findEnabledPath'>;
}

/** For apps' pages, which say which app they are. It has to be on, so the name is a real one. */
export const handleStorage = (
  dispatcher: IpcDispatcher,
  { storage, secrets, catalogue }: StorageDeps,
): void => {
  const checkIsOn = (name: string): void => {
    if (catalogue.findEnabledPath(name) !== undefined) return;
    throw new OfftabError('APP_UNAVAILABLE', "That app isn't on.");
  };
  handleConfigAndData(dispatcher, storage, checkIsOn);
  handleSecrets(dispatcher, secrets, checkIsOn);
};
