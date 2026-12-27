import { targetOf, toAppNotification } from '../shared/app-notification';
import { OfftabError } from '../shared/errors';
import type { AppSecrets } from './app-secrets';
import type { AppStorage } from './app-storage';
import type { Badges } from './badges';
import type { IpcCaller, IpcDispatcher } from './ipc-dispatcher';
import type { NotificationStore } from './notification-store';
import type { Notifier } from './notifier';

interface AppCallDeps {
  readonly badges: Pick<Badges, 'set'>;
  readonly notifications: Pick<NotificationStore, 'getAll' | 'markRead'>;
  readonly notifier: Pick<Notifier, 'send'>;
  readonly secrets: AppSecrets;
  readonly storage: AppStorage;
}

export const appNameOf = (caller: IpcCaller): string => {
  if (caller.kind === 'app') return caller.name;
  throw new OfftabError('NOT_AN_APP', "Only an app's own program can call this.");
};

/** These work while the app is off too, so its setup hooks can use them. */
const handleAppStorage = (dispatcher: IpcDispatcher, storage: AppStorage): void => {
  dispatcher.handle('app.getConfig', (_request, caller) => storage.getConfig(appNameOf(caller)));
  dispatcher.handle('app.setConfig', ({ config }, caller) =>
    storage.setConfig(appNameOf(caller), config),
  );
  dispatcher.handle('app.getData', ({ key }, caller) => storage.getData(appNameOf(caller), key));
  dispatcher.handle('app.setData', ({ key, value }, caller) =>
    storage.setData(appNameOf(caller), key, value),
  );
  dispatcher.handle('app.deleteData', ({ key }, caller) =>
    storage.deleteData(appNameOf(caller), key),
  );
};

const handleAppSecrets = (dispatcher: IpcDispatcher, secrets: AppSecrets): void => {
  dispatcher.handle('app.getSecret', ({ key }, caller) => secrets.get(appNameOf(caller), key));
  dispatcher.handle('app.setSecret', ({ key, value }, caller) =>
    secrets.set(appNameOf(caller), key, value),
  );
  dispatcher.handle('app.deleteSecret', ({ key }, caller) =>
    secrets.remove(appNameOf(caller), key),
  );
};

/** What apps' own processes can do. Each call only reaches the app that made it. */
export const handleAppCalls = (
  dispatcher: IpcDispatcher,
  { badges, notifications, notifier, secrets, storage }: AppCallDeps,
): void => {
  const ownOf = (caller: IpcCaller) => {
    const name = appNameOf(caller);
    return notifications.getAll().filter(({ app }) => app === name);
  };

  dispatcher.handle('app.notify', ({ title, body, link, route }, caller) => {
    notifier.send({ app: appNameOf(caller), title, body, target: targetOf({ link, route }) });
  });
  dispatcher.handle('app.listNotifications', (_request, caller) =>
    ownOf(caller).map(toAppNotification),
  );
  dispatcher.handle('app.ackNotifications', ({ ids }, caller) => {
    const unread = ownOf(caller).filter(({ isRead }) => !isRead);
    const chosen = unread.map(({ id }) => id).filter((id) => ids?.includes(id) ?? true);
    if (chosen.length > 0) notifications.markRead(chosen);
  });
  dispatcher.handle('app.setBadge', ({ badge }, caller) => {
    badges.set(appNameOf(caller), badge);
  });
  handleAppStorage(dispatcher, storage);
  handleAppSecrets(dispatcher, secrets);
};
