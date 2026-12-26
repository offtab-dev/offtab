import { createInterface } from 'node:readline';
import { setTimeout as sleep } from 'node:timers/promises';

/**
 * Runs beside Offtab, by itself. Each line of input is the process groups of the backends that are
 * running. The input ends when Offtab does, and whatever is left then is stopped.
 */
const GRACE_MS = 5000;
const CHECK_INTERVAL_MS = 50;

/** Says whether anything in the group was there. Signal 0 only asks. */
const signalGroup = (group: number, signal: NodeJS.Signals | 0): boolean => {
  try {
    process.kill(-group, signal);
    return true;
  } catch {
    return false;
  }
};

const stopGroup = async (group: number): Promise<void> => {
  const deadline = Date.now() + GRACE_MS;
  signalGroup(group, 'SIGTERM');
  while (signalGroup(group, 0) && Date.now() < deadline) await sleep(CHECK_INTERVAL_MS);
  signalGroup(group, 'SIGKILL');
};

let groups: number[] = [];
for await (const line of createInterface({ input: process.stdin })) {
  groups = line.split(' ').filter(Boolean).map(Number);
}
await Promise.all(groups.map(stopGroup));
