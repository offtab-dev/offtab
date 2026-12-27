import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { callOfftab, OfftabError } from './call-offtab.mts';

export { OfftabError };

const MAX_AGE_SECONDS = 60;
const MS_PER_SECOND = 1000;
/** `{timestamp}:{signature}` */
const HEADER = /^([0-9]{1,12}):([0-9a-f]{64})$/;

/** Part of Node's `IncomingMessage`. */
export interface BackendRequest {
  readonly method?: string | undefined;
  /** The path and query, exactly as they arrived. */
  readonly url?: string | undefined;
  readonly headers: Readonly<Record<string, string | readonly string[] | undefined>>;
}

/**
 * Whether Offtab sent a request. `body` is the whole body as it arrived, before it's parsed.
 * Always false when the backend wasn't started by Offtab.
 */
export const isFromOfftab = (
  { method = '', url = '', headers }: BackendRequest,
  body: Uint8Array | string = '',
): boolean => {
  const secret = process.env.OFFTAB_SECRET;
  const [, timestamp, signature] = HEADER.exec(String(headers['x-offtab-proxy'])) ?? [];
  if (!secret || timestamp === undefined || signature === undefined) return false;
  if (Math.abs(Date.now() / MS_PER_SECOND - Number(timestamp)) > MAX_AGE_SECONDS) return false;

  const bodyHash = createHash('sha256').update(body).digest('hex');
  const message = [timestamp, method, url, bodyHash].join(':');
  const expected = createHmac('sha256', secret).update(message).digest();
  return timingSafeEqual(expected, Buffer.from(signature, 'hex'));
};

export interface OfftabInfo {
  readonly name: string;
  readonly version: string;
  /** Node's name for the system: `linux`, `darwin` or `win32`. */
  readonly platform: string;
}

/** Which Offtab this is. Like every call, it throws an `OfftabError` if it fails. */
export const getOfftabInfo = async (): Promise<OfftabInfo> =>
  (await callOfftab('app.getInfo')) as OfftabInfo;

interface NotificationText {
  readonly title: string;
  readonly body: string;
}

interface OpensLink {
  /** A web page to open in the browser: http or https. */
  readonly link: string;
  readonly route?: never;
}

interface OpensRoute {
  /** One of the app's pages to open, such as `/settings`. */
  readonly route: string;
  readonly link?: never;
}

interface OpensApp {
  readonly link?: never;
  readonly route?: never;
}

/** What to send. Without a `link` or `route`, it opens the app's first page. */
export type NotifyOptions = NotificationText & (OpensLink | OpensRoute | OpensApp);

/** A notification the app has sent. */
export interface AppNotification extends NotificationText {
  readonly id: string;
  readonly link?: string;
  readonly route?: string;
  /** Milliseconds since 1970. */
  readonly createdAt: number;
  readonly isRead: boolean;
}

/** Shows a desktop pop-up and adds it to Offtab's notifications panel. */
export const notify = async (options: NotifyOptions): Promise<void> => {
  await callOfftab('app.notify', options);
};

/** The app's own notifications, oldest first. */
export const listNotifications = async (): Promise<readonly AppNotification[]> =>
  (await callOfftab('app.listNotifications')) as readonly AppNotification[];

/** Marks the app's notifications read: the ones with these ids, or all of them. */
export const ackNotifications = async (ids?: readonly string[]): Promise<void> => {
  await callOfftab('app.ackNotifications', { ids });
};

/**
 * Shows a number, or a short word such as "Live", beside the app in the sidebar, until the app
 * changes it. 0 or empty text removes it.
 */
export const setBadge = async (badge: number | string): Promise<void> => {
  await callOfftab('app.setBadge', { badge });
};

/** The app's settings, with the defaults from `setup.configSchema` in `app.json`. */
export const getAppConfig = async (): Promise<Readonly<Record<string, unknown>>> =>
  (await callOfftab('app.getConfig')) as Readonly<Record<string, unknown>>;

/** Replaces all the settings. Fails if they don't match `setup.configSchema`. */
export const setAppConfig = async (config: Readonly<Record<string, unknown>>): Promise<void> => {
  await callOfftab('app.setConfig', { config });
};

/** What was saved with this key, or `null`. */
export const getData = (key: string): Promise<unknown> => callOfftab('app.getData', { key });

/** Saves a JSON value. The app's pages can read it too. */
export const setData = async (key: string, value: unknown): Promise<void> => {
  await callOfftab('app.setData', { key, value });
};

export const deleteData = async (key: string): Promise<void> => {
  await callOfftab('app.deleteData', { key });
};

/** The secret saved with this key, or `null`. Never log it. */
export const getSecret = async (key: string): Promise<string | null> =>
  (await callOfftab('app.getSecret', { key })) as string | null;

/** Saves text encrypted, such as an access token. */
export const setSecret = async (key: string, value: string): Promise<void> => {
  await callOfftab('app.setSecret', { key, value });
};

export const deleteSecret = async (key: string): Promise<void> => {
  await callOfftab('app.deleteSecret', { key });
};

/** The folder for the app's data. It's kept when the app is updated. */
export const getDataDir = (): string => {
  const folder = process.env.OFFTAB_DATA_DIR;
  if (folder) return folder;
  throw new OfftabError('NOT_IN_OFFTAB', 'OFFTAB_DATA_DIR is only set for programs Offtab starts.');
};
