import { setTimeout as sleep } from 'node:timers/promises';
import { BACKEND_HOST } from './backend-port';

const INTERVAL_MS = 200;
const REQUEST_TIMEOUT_MS = 2000;

const isHealthy = async (url: string, signal: AbortSignal): Promise<boolean> => {
  try {
    const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
    const response = await fetch(url, { signal: AbortSignal.any([signal, timeout]) });
    await response.body?.cancel();
    return response.ok;
  } catch {
    return false; // Not listening yet.
  }
};

/** Asks until the backend answers with a 2xx status. Gives false if `signal` stops it first. */
export const waitUntilHealthy = async (
  port: number,
  path: string,
  signal: AbortSignal,
): Promise<boolean> => {
  const url = `http://${BACKEND_HOST}:${String(port)}${path}`;
  while (!signal.aborted) {
    if (await isHealthy(url, signal)) return true;
    await sleep(INTERVAL_MS);
  }
  return false;
};
