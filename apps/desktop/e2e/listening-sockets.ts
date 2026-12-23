import { readdir, readFile, readlink } from 'node:fs/promises';

const TCP_TABLES = ['/proc/net/tcp', '/proc/net/tcp6'];
const LISTEN_STATE = '0A';

/** Socket inode → port, for every listening TCP socket on the machine (Linux only). */
const listeningSockets = async (): Promise<Map<string, number>> => {
  const sockets = new Map<string, number>();
  for (const table of TCP_TABLES) {
    const rows = (await readFile(table, 'utf8')).trim().split('\n').slice(1);
    for (const row of rows) {
      const columns = row.trim().split(/\s+/);
      const [localAddress, state, inode] = [columns[1], columns[3], columns[9]];
      if (state !== LISTEN_STATE || !localAddress || !inode) continue;
      sockets.set(inode, Number.parseInt(localAddress.split(':')[1] ?? '', 16));
    }
  }
  return sockets;
};

const parentOf = async (pid: string): Promise<string | undefined> => {
  try {
    const stat = await readFile(`/proc/${pid}/stat`, 'utf8');
    return stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1];
  } catch {
    return undefined;
  }
};

/** The process and all its descendants. */
const processTree = async (rootPid: number): Promise<string[]> => {
  const pids = (await readdir('/proc')).filter((entry) => /^\d+$/.test(entry));
  const parents = new Map(
    await Promise.all(pids.map(async (pid) => [pid, await parentOf(pid)] as const)),
  );
  const tree = [String(rootPid)];
  // The loop also visits pids pushed while it runs.
  for (const current of tree) {
    for (const [pid, parent] of parents) if (parent === current) tree.push(pid);
  }
  return tree;
};

const socketInodesOf = async (pid: string): Promise<string[]> => {
  try {
    const fds = await readdir(`/proc/${pid}/fd`);
    const targets = await Promise.all(
      fds.map((fd) => readlink(`/proc/${pid}/fd/${fd}`).catch(() => '')),
    );
    return targets.flatMap((target) => /^socket:\[(\d+)\]$/.exec(target)?.slice(1) ?? []);
  } catch {
    return [];
  }
};

/** TCP ports that a process or any of its children is listening on (Linux only). */
export const listeningPortsOf = async (rootPid: number): Promise<number[]> => {
  const sockets = await listeningSockets();
  const inodes = (await Promise.all((await processTree(rootPid)).map(socketInodesOf))).flat();
  return inodes.flatMap((inode) => {
    const port = sockets.get(inode);
    return port === undefined ? [] : [port];
  });
};
