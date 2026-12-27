import { manifestSchema } from '@offtab/manifest/manifest-schema';
import { beforeEach, expect, it } from 'vitest';
import type { AppApproval } from '../shared/app-approval';
import { ipcContract } from '../shared/ipc-contract';
import type { IpcChannel } from '../shared/ipc-contract';
import { CHANNEL_PERMISSIONS, createPermissionCheck } from './app-permissions';
import type { InstalledApp } from './installed-apps';
import type { IpcCaller } from './ipc-dispatcher';

const BACKEND: IpcCaller = { kind: 'app', name: 'hello' };
const PAGE: IpcCaller = { kind: 'page', site: 'offtab://ui' };

let app: InstalledApp | undefined;
let pending: AppApproval | undefined;
let asksFor: object;

const approvalOf = (permissions: AppApproval['permissions']): AppApproval => ({
  permissions,
  hooks: {},
});

const check = createPermissionCheck({
  catalogue: {
    find: (name) => {
      const details = { name, version: '1.0.0', displayName: 'Hello', description: 'Hi.' };
      const manifest = manifestSchema.parse({ ...details, permissions: asksFor });
      return { folder: name, path: `/apps/${name}`, manifest };
    },
  },
  installedApps: { getAll: () => new Map(app && [['hello', app]]) },
  findPending: () => pending,
});

const calling = (caller: IpcCaller, channel: IpcChannel, request?: unknown) => () => {
  check(caller, channel, request);
};

beforeEach(() => {
  asksFor = {};
  pending = undefined;
  app = {
    isEnabled: true,
    folder: 'hello',
    lastSeenVersion: '1.0.0',
    approved: approvalOf({ storage: true, notifications: false }),
    revoked: [],
    isDevMode: false,
  };
});

it("covers every call an app can make, apart from the ones that don't need asking", () => {
  const channels = Object.keys(ipcContract) as IpcChannel[];
  const forApps = channels.filter((channel) => /^(app|storage|secrets)\./.test(channel));
  expect(forApps.filter((channel) => !CHANNEL_PERMISSIONS[channel])).toEqual([
    'app.getInfo',
    'app.listNotifications',
    'app.ackNotifications',
    'app.setBadge',
  ]);
});

it('allows what the user agreed to, from a backend and a page', () => {
  expect(calling(BACKEND, 'app.getConfig')).not.toThrow();
  expect(calling(PAGE, 'storage.getConfig', { name: 'hello' })).not.toThrow();
  expect(calling(PAGE, 'ui.getState')).not.toThrow();
});

it('names the missing permission, and says what to do', () => {
  const add = 'Add "notifications": true to "permissions" in app.json.';
  expect(calling(BACKEND, 'app.notify')).toThrow(add);
  expect(calling(PAGE, 'notifications.send', { app: 'hello' })).toThrow(add);
  asksFor = { notifications: true };
  expect(calling(BACKEND, 'app.notify')).toThrow('hasn\'t agreed to "notifications" yet');
});

it('refuses a permission the user turned off', () => {
  if (app) app = { ...app, revoked: ['storage'] };
  expect(calling(BACKEND, 'app.setData')).toThrow('turned off this app\'s "storage"');
});

it('uses what was just agreed to while an app is set up', () => {
  app = undefined;
  expect(calling(BACKEND, 'app.getSecret')).toThrow("isn't on");
  pending = approvalOf({ secrets: true });
  expect(calling(BACKEND, 'app.getSecret')).not.toThrow();
});

it("refuses a page that doesn't say which app it is", () => {
  expect(calling(PAGE, 'app.setData', { key: 'a', value: 1 })).toThrow('Only an app');
});
