import { createServer } from 'node:http';
import { getAppConfig, getData, setAppConfig, setData } from 'offtab';

/** A backend that shows what's saved. POST changes it first. */
createServer((request, response) => {
  const respond = async (): Promise<void> => {
    if (request.url === '/health') return void response.end();
    if (request.method === 'POST') {
      await setAppConfig({ team: 'Leeds' });
      await setData('from', 'backend');
    }
    response.end(JSON.stringify([await getAppConfig(), await getData('from')]));
  };
  void respond();
}).listen(Number(process.env.PORT), '127.0.0.1');
