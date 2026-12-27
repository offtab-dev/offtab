import { createServer } from 'node:http';
import { getAppConfig, getData, getSecret, OfftabError, setAppConfig, setData } from 'offtab';

const change = async (): Promise<void> => {
  await setAppConfig({ team: 'Leeds' });
  await setData('from', 'backend');
};

/** What's saved, or the code of a refused call. */
const readSaved = async (): Promise<unknown> => {
  try {
    return [await getAppConfig(), await getData('from')];
  } catch (error) {
    return error instanceof OfftabError ? error.code : String(error);
  }
};

/** A backend that shows what's saved. POST changes it first. */
createServer((request, response) => {
  const respond = async (): Promise<void> => {
    if (request.url === '/health') return void response.end();
    if (request.url === '/api/secret') return void response.end(await getSecret('token'));
    if (request.method === 'POST') await change();
    response.end(JSON.stringify(await readSaved()));
  };
  void respond();
}).listen(Number(process.env.PORT), '127.0.0.1');
