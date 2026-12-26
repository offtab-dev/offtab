import { once } from 'node:events';
import { createServer } from 'node:net';
import { OfftabError } from '../shared/errors';

/** Backends listen here, so other computers can't reach them. */
export const BACKEND_HOST = '127.0.0.1';

/**
 * A port nothing is using. Checks a fixed port too, or another program's answer could pass for the
 * backend's.
 */
export const findPort = async (wanted: number | 'auto'): Promise<number> => {
  const server = createServer();
  try {
    server.listen(wanted === 'auto' ? 0 : wanted, BACKEND_HOST);
    await once(server, 'listening');
    const address = server.address();
    if (address === null || typeof address === 'string') throw new Error('No port');
    server.close();
    await once(server, 'close');
    return address.port;
  } catch (cause) {
    const message = `Port ${String(wanted)} can't be used. Another program may be using it.`;
    throw new OfftabError('BACKEND_PORT_UNAVAILABLE', message, { cause });
  }
};
