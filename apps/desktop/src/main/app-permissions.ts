import { z } from 'zod';
import type { AppApproval } from '../shared/app-approval';
import { OfftabError } from '../shared/errors';
import type { IpcChannel } from '../shared/ipc-contract';
import type { PermissionName } from '../shared/permissions';
import { appNameOf } from './app-call-handlers';
import type { AppCatalogue } from './app-catalogue';
import type { InstalledApps } from './installed-apps';
import type { AccessCheck, IpcCaller } from './ipc-dispatcher';

/** What an app needs for each call. It can make any call that isn't here without asking. */
export const CHANNEL_PERMISSIONS: Readonly<Partial<Record<IpcChannel, PermissionName>>> = {
  'app.notify': 'notifications',
  'notifications.send': 'notifications',
  'app.getConfig': 'storage',
  'app.setConfig': 'storage',
  'app.getData': 'storage',
  'app.setData': 'storage',
  'app.deleteData': 'storage',
  'storage.getConfig': 'storage',
  'storage.setConfig': 'storage',
  'storage.getData': 'storage',
  'storage.setData': 'storage',
  'storage.deleteData': 'storage',
  'app.getSecret': 'secrets',
  'app.setSecret': 'secrets',
  'app.deleteSecret': 'secrets',
  'secrets.has': 'secrets',
  'secrets.set': 'secrets',
  'secrets.delete': 'secrets',
};

interface PermissionDeps {
  readonly catalogue: Pick<AppCatalogue, 'find'>;
  readonly installedApps: Pick<InstalledApps, 'getAll'>;
  /** What the user just agreed to, for an app that's being set up. */
  readonly findPending: (name: string) => AppApproval | undefined;
}

const pageRequestSchema = z.object({ name: z.string().optional(), app: z.string().optional() });

/** Apps' pages say which app they are in the request. */
const callingApp = (caller: IpcCaller, request: unknown): string => {
  if (caller.kind === 'app') return caller.name;
  const fields = pageRequestSchema.safeParse(request).data;
  return fields?.name ?? fields?.app ?? appNameOf(caller);
};

const refuse = (message: string): never => {
  throw new OfftabError('PERMISSION_DENIED', message);
};

/** Refuses calls that need a permission the app doesn't have. */
export const createPermissionCheck = ({
  catalogue,
  installedApps,
  findPending,
}: PermissionDeps): AccessCheck => {
  const check = (name: string, permission: PermissionName): void => {
    const saved = installedApps.getAll().get(name);
    const approval = findPending(name) ?? saved?.approved;
    if (!approval) throw new OfftabError('APP_UNAVAILABLE', "That app isn't on.");
    if (saved?.revoked.includes(permission)) {
      refuse(`The user turned off this app's "${permission}" permission.`);
    }
    if (approval.permissions[permission] === true) return;
    if (catalogue.find(name)?.manifest.permissions[permission] === true) {
      refuse(
        `The user hasn't agreed to "${permission}" yet. Turn the app off and on to review it.`,
      );
    }
    refuse(`Add "${permission}": true to "permissions" in app.json.`);
  };

  return (caller, channel, request) => {
    const permission = CHANNEL_PERMISSIONS[channel];
    if (permission) check(callingApp(caller, request), permission);
  };
};
