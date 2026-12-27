import { OfftabError } from '../shared/errors';
import type { AppCatalogue } from './app-catalogue';
import type { AppStorage } from './app-storage';
import type { IpcDispatcher } from './ipc-dispatcher';

/** For apps' pages, which say which app they are. It has to be on, so the name is a real one. */
export const handleStorage = (
  dispatcher: IpcDispatcher,
  storage: AppStorage,
  catalogue: Pick<AppCatalogue, 'findEnabledPath'>,
): void => {
  const checkIsOn = (name: string): void => {
    if (catalogue.findEnabledPath(name) !== undefined) return;
    throw new OfftabError('APP_UNAVAILABLE', "That app isn't on.");
  };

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
