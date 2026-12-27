import {
  ackNotifications,
  deleteData,
  deleteSecret,
  getAppConfig,
  getData,
  getDataDir,
  getOfftabInfo,
  getSecret,
  listNotifications,
  notify,
  OfftabError,
  setAppConfig,
  setBadge,
  setData,
  setSecret,
} from 'offtab';
import type { NotifyOptions } from 'offtab';

/** Makes the same calls as client_calls.py, and prints what happened. */
const CALLS_AT_ONCE = 20;

const codeOf = async (call: () => unknown): Promise<string> => {
  try {
    await call();
    return 'no error';
  } catch (error) {
    return error instanceof OfftabError ? error.code : String(error);
  }
};

const readFlags = async () => (await listNotifications()).map(({ isRead }) => isRead);

const infos = await Promise.all(Array.from({ length: CALLS_AT_ONCE }, getOfftabInfo));

await notify({ title: 'Goal', body: 'Zoë 1-0', route: '/scores' });
await notify({ title: 'Report', body: 'Full time', link: 'https://example.com' });
await notify({ title: 'Hello', body: '' });
const sent = await listNotifications();
const read: boolean[][] = [];
await ackNotifications([]);
read.push(await readFlags());
await ackNotifications([sent[1]?.id ?? '', 'unknown']);
read.push(await readFlags());
await ackNotifications();
read.push(await readFlags());
await setBadge('Live');

const configs = [await getAppConfig()];
await setAppConfig({ minutes: 5 });
configs.push(await getAppConfig());
await setData('notes', [{ text: 'Zoë' }, null]);
await setData('old', 1);
await deleteData('old');
const data = [await getData('notes'), await getData('old')];
await setSecret('token', 'Zoë');
await setSecret('old', '1');
await deleteSecret('old');
const secrets = [await getSecret('token'), await getSecret('old')];

const both = { title: 'Both', body: '', link: 'https://example.com', route: '/' };
const codes = [
  await codeOf(() => notify(both as unknown as NotifyOptions)),
  await codeOf(() => notify({ title: 'File', body: '', link: 'file:///etc/passwd' })),
  await codeOf(() => setAppConfig({ minutes: 'five' })),
];
const dataDir = getDataDir();
process.env.OFFTAB_SOCKET = `${String(process.env.OFFTAB_SOCKET)}-gone`;
codes.push(await codeOf(getOfftabInfo));
delete process.env.OFFTAB_SOCKET;
delete process.env.OFFTAB_DATA_DIR;
codes.push(await codeOf(getOfftabInfo), await codeOf(getDataDir));

const texts = sent.map(({ title, body, link, route }) => [
  title,
  body,
  link ?? null,
  route ?? null,
]);
const platforms = infos.map(({ platform }) => platform);
process.stdout.write(
  JSON.stringify({ platforms, sent: texts, read, configs, data, secrets, codes, dataDir }),
);
