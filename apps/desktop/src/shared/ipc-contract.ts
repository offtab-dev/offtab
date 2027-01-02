import { z } from 'zod';
import { appApprovalSchema, appGrantsSchema } from './app-approval';
import { appNotificationSchema, notifyOptionsSchema } from './app-notification';
import { appSummarySchema } from './app-summary';
import { BACKEND_STATUSES } from './backend-status';
import { exampleNameSchema, exampleSchema } from './examples';
import { newNotificationSchema, notificationSchema } from './notification';
import { notificationLimitsSchema } from './notification-limits';
import { PERMISSION_NAMES } from './permissions';
import { nodeStatusSchema } from './node-status';
import { SANDBOX_LEVELS } from './sandbox-level';
import { THEME_CHOICES } from './theme';
import { updateStatusSchema } from './update-status';
import { webAnswerSchema, webRequestSchema } from './web-request';

/** A number, or a word or two such as "Live". */
const badgeSchema = z.union([z.number(), z.string()]);
const nameSchema = z.object({ name: z.string() });
const nameAndKeySchema = nameSchema.extend({ key: z.string() });
const configSchema = z.record(z.string(), z.json());
/** Read from a JSON file, so there's no need to check the values. */
const savedConfigSchema = z.record(z.string(), z.unknown());
const idsSchema = z.object({ ids: z.array(z.string()) });

/** Every IPC channel the renderer can call, with its request and response schemas. */
export const ipcContract = {
  'app.getInfo': {
    request: z.undefined(),
    response: z.object({ name: z.string(), version: z.string(), platform: z.string() }),
  },
  /**
   * These are for apps' own processes. Offtab knows which app is calling. The names are public, so
   * keep them the same: `docs/backend-sdk.md` lists them.
   */
  'app.notify': { request: notifyOptionsSchema, response: z.undefined() },
  /** Oldest first. */
  'app.listNotifications': { request: z.undefined(), response: z.array(appNotificationSchema) },
  /** Marks these read, or all of the app's without `ids`. */
  'app.ackNotifications': {
    request: z.object({ ids: z.array(z.string()).optional() }),
    response: z.undefined(),
  },
  'app.setBadge': { request: z.object({ badge: badgeSchema }), response: z.undefined() },
  'app.getConfig': { request: z.undefined(), response: savedConfigSchema },
  'app.setConfig': { request: z.object({ config: configSchema }), response: z.undefined() },
  /** `null` when nothing is saved with this key. */
  'app.getData': { request: z.object({ key: z.string() }), response: z.unknown() },
  'app.setData': {
    request: z.object({ key: z.string(), value: z.json() }),
    response: z.undefined(),
  },
  'app.deleteData': { request: z.object({ key: z.string() }), response: z.undefined() },
  /** `null` when nothing is saved with this key. */
  'app.getSecret': { request: z.object({ key: z.string() }), response: z.string().nullable() },
  'app.setSecret': {
    request: z.object({ key: z.string(), value: z.string() }),
    response: z.undefined(),
  },
  'app.deleteSecret': { request: z.object({ key: z.string() }), response: z.undefined() },
  'window.minimize': { request: z.undefined(), response: z.undefined() },
  'window.toggleMaximize': { request: z.undefined(), response: z.undefined() },
  'window.close': { request: z.undefined(), response: z.undefined() },
  'window.getState': {
    request: z.undefined(),
    response: z.object({ isMaximized: z.boolean() }),
  },
  'ui.getState': {
    request: z.undefined(),
    response: z.object({
      sidebarCollapsed: z.boolean(),
      theme: z.enum(THEME_CHOICES),
      isDoNotDisturb: z.boolean(),
    }),
  },
  'ui.setSidebarCollapsed': {
    request: z.object({ collapsed: z.boolean() }),
    response: z.undefined(),
  },
  'apps.list': {
    request: z.undefined(),
    /** `wasReset` means `apps.json` was corrupt, so every app is new again. */
    response: z.object({ apps: z.array(appSummarySchema), wasReset: z.boolean() }),
  },
  /** Makes a new app from the starter template. `displayName` is what the user typed. */
  'apps.create': {
    request: z.object({ displayName: z.string() }),
    /** `location` is the app's folder, for display. */
    response: z.object({ name: z.string(), location: z.string() }),
  },
  'examples.list': {
    request: z.undefined(),
    response: z.object({ examples: z.array(exampleSchema) }),
  },
  /** Copies an example into the apps folder. `location` is its new folder, for display. */
  'examples.add': {
    request: z.object({ name: exampleNameSchema }),
    response: z.object({ name: z.string(), location: z.string() }),
  },
  'apps.rescan': { request: z.undefined(), response: z.undefined() },
  'apps.showInFolder': { request: z.object({ folder: z.string() }), response: z.undefined() },
  /** Forgets an app whose folder has gone. */
  'apps.forget': {
    request: z.object({ name: z.string(), shouldKeepData: z.boolean() }),
    response: z.undefined(),
  },
  /** What the user has to agree to before the app can be enabled. */
  'apps.getReview': { request: z.object({ name: z.string() }), response: appApprovalSchema },
  /** What the user agreed to, for an app that's on. For any other app, what it asks for now. */
  'apps.getApproval': { request: nameSchema, response: appGrantsSchema },
  /** Turns off a permission the user agreed to, or turns it back on. Applies straight away. */
  'apps.setPermission': {
    request: nameSchema.extend({ permission: z.enum(PERMISSION_NAMES), isAllowed: z.boolean() }),
    response: z.undefined(),
  },
  'apps.enable': {
    /** `approval` is the review the user just agreed to. */
    request: z.object({ name: z.string(), approval: appApprovalSchema.optional() }),
    response: z.undefined(),
  },
  'apps.disable': { request: z.object({ name: z.string() }), response: z.undefined() },
  /** Reads `app.json` again and restarts the app's backend. The caller reloads its page. */
  'apps.restart': { request: nameSchema, response: z.undefined() },
  /** `stamp` changes when any file in the app's `ui` folder does. */
  'apps.getUiStamp': {
    request: z.object({ name: z.string() }),
    response: z.object({ stamp: z.string() }),
  },
  /** The last lines of an app's log. */
  'apps.getLog': {
    /** `knownStamp` is the last one the caller saw. */
    request: z.object({ name: z.string(), knownStamp: z.string().nullable() }),
    /** `text` is `null` when the log hasn't changed. */
    response: z.object({ stamp: z.string(), text: z.string().nullable() }),
  },
  /** By app name. Only has apps that are on and have a backend. */
  'backends.getStatuses': {
    request: z.undefined(),
    response: z.object({ statuses: z.record(z.string(), z.enum(BACKEND_STATUSES)) }),
  },
  /** `isAvailable` says whether the sandbox works on this computer, whatever the level is. */
  'sandbox.getStatus': {
    request: z.undefined(),
    response: z.object({ isAvailable: z.boolean(), level: z.enum(SANDBOX_LEVELS) }),
  },
  /** For programs that start from now on. */
  'sandbox.setLevel': {
    request: z.object({ level: z.enum(SANDBOX_LEVELS) }),
    response: z.undefined(),
  },
  /** The Node for apps' backends and setup commands. This looks for it again. */
  'node.getStatus': { request: z.undefined(), response: nodeStatusSchema },
  /** For programs that start from now on. */
  'node.choose': {
    request: z.object({ choice: z.enum(['automatic', 'built-in']) }),
    response: nodeStatusSchema,
  },
  /** Asks the user for the file. Nothing changes if they cancel. */
  'node.chooseFile': { request: z.undefined(), response: nodeStatusSchema },
  'appsDirectory.getStatus': {
    request: z.undefined(),
    /** `path` is the saved directory, or the suggested one when none has been chosen. */
    response: z.object({ state: z.enum(['unset', 'missing', 'ready']), path: z.string() }),
  },
  'appsDirectory.open': { request: z.undefined(), response: z.undefined() },
  'appsDirectory.browse': {
    request: z.undefined(),
    /** `null` when the user cancels. */
    response: z.object({ path: z.string().nullable() }),
  },
  'appsDirectory.choose': {
    request: z.object({ path: z.string() }),
    response: z.undefined(),
  },
  /** Where Offtab keeps its settings, logs and apps' data. */
  'dataFolder.getPath': { request: z.undefined(), response: z.object({ path: z.string() }) },
  'dataFolder.open': { request: z.undefined(), response: z.undefined() },
  'notifications.send': { request: newNotificationSchema, response: z.undefined() },
  'notifications.list': {
    /** `knownRevision` is the last one the caller saw. */
    request: z.object({ knownRevision: z.number().nullable() }),
    /** Oldest first. `null` when nothing has changed. */
    response: z.object({
      revision: z.number(),
      notifications: z.array(notificationSchema).nullable(),
    }),
  },
  'notifications.open': { request: z.object({ id: z.string() }), response: z.undefined() },
  'notifications.markRead': { request: idsSchema, response: z.undefined() },
  'notifications.remove': { request: idsSchema, response: z.undefined() },
  'notifications.getLimits': { request: z.undefined(), response: notificationLimitsSchema },
  /** Removes older notifications straight away. */
  'notifications.setLimits': { request: notificationLimitsSchema, response: z.undefined() },
  /** What each app shows beside its name in the sidebar, by app name. Apps without one aren't in it. */
  'badges.list': {
    request: z.undefined(),
    response: z.object({ badges: z.record(z.string(), badgeSchema) }),
  },
  /** 0 or empty text removes it. */
  'badges.set': {
    request: z.object({ name: z.string(), badge: badgeSchema }),
    response: z.undefined(),
  },
  /** The same as `app.getConfig` and the rest, for apps' pages. */
  'storage.getConfig': { request: nameSchema, response: savedConfigSchema },
  'storage.setConfig': {
    request: nameSchema.extend({ config: configSchema }),
    response: z.undefined(),
  },
  'storage.getData': { request: nameAndKeySchema, response: z.unknown() },
  'storage.setData': {
    request: nameAndKeySchema.extend({ value: z.json() }),
    response: z.undefined(),
  },
  'storage.deleteData': { request: nameAndKeySchema, response: z.undefined() },
  /** Pages can't read a secret, only their app's own processes can. */
  'secrets.has': { request: nameAndKeySchema, response: z.boolean() },
  'secrets.set': {
    request: nameAndKeySchema.extend({ value: z.string() }),
    response: z.undefined(),
  },
  'secrets.delete': { request: nameAndKeySchema, response: z.undefined() },
  /** Checks the host itself, and any that the site redirects to. */
  'network.fetch': {
    request: nameSchema.extend({ request: webRequestSchema }),
    response: webAnswerSchema,
  },
  'updates.getStatus': { request: z.undefined(), response: updateStatusSchema },
  /** Looks for a newer version, and downloads it. */
  'updates.check': { request: z.undefined(), response: z.undefined() },
  /** Stops every app, then installs the downloaded update and opens Offtab again. */
  'updates.install': { request: z.undefined(), response: z.undefined() },
  'ui.setDoNotDisturb': { request: z.object({ isOn: z.boolean() }), response: z.undefined() },
  'ui.setTheme': { request: z.object({ theme: z.enum(THEME_CHOICES) }), response: z.undefined() },
} as const;

export type IpcContract = typeof ipcContract;
export type IpcChannel = keyof IpcContract;

/**
 * The channels that apps' own processes can call too, such as their backends. The rest control
 * Offtab, or trust the caller to say which app it is.
 */
export const APP_CHANNELS: ReadonlySet<IpcChannel> = new Set<IpcChannel>([
  'app.getInfo',
  'app.notify',
  'app.listNotifications',
  'app.ackNotifications',
  'app.setBadge',
  'app.getConfig',
  'app.setConfig',
  'app.getData',
  'app.setData',
  'app.deleteData',
  'app.getSecret',
  'app.setSecret',
  'app.deleteSecret',
]);

export type IpcRequest<C extends IpcChannel> = z.input<IpcContract[C]['request']>;
export type IpcResponse<C extends IpcChannel> = z.output<IpcContract[C]['response']>;

/** Arguments after the channel name: none when the request is `undefined`. */
export type IpcRequestArgs<C extends IpcChannel> =
  IpcRequest<C> extends undefined ? [] : [request: IpcRequest<C>];
