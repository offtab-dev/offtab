import { createServer } from 'node:http';
import { getAppConfig, getData, getSecret, setAppConfig, setData } from 'offtab';

/** A backend that shows what's saved. POST changes it first. */
createServer((request, response) => {
  const respond = async (): Promise<void> => {
    if (request.url === '/health') return void response.end();
    if (request.url === '/api/secret') return void response.end(await getSecret('token'));
    if (request.method === 'POST') {
      await setAppConfig({ team: 'Leeds' });
      await setData('from', 'backend');
    }
    response.end(JSON.stringify([await getAppConfig(), await getData('from')]));
  };
  void respond();
}).listen(Number(process.env.PORT), '127.0.0.1');
