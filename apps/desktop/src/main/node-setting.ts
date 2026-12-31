import { OfftabError } from '../shared/errors';
import { OLDEST_NODE } from '../shared/node-status';
import type { AppNode, NodeChoice, NodeStatus } from '../shared/node-status';
import type { AppStateStore } from './app-state';
import type { ClientFiles } from './client-files';
import { builtInNode, findAppNode } from './computer-node';
import type { Logger } from './logger';
import { probeNode } from './node-probe';
import { writeNodeShim } from './node-shim';
import { createTurns } from './turns';

/** The Node for apps, which the user can choose in Offtab's settings. */
export interface NodeSetting {
  /** The one for programs that start now. */
  readonly getNode: () => AppNode;
  /** The PATH for apps' programs, which finds that Node first. */
  readonly getProgramPath: () => string;
  /** Looks again, as the user may have installed another. */
  readonly refresh: () => Promise<NodeStatus>;
  readonly choose: (choice: Exclude<NodeChoice, 'file'>) => Promise<NodeStatus>;
  /** Refuses a file that isn't a Node that Offtab can use. */
  readonly chooseFile: (file: string) => Promise<NodeStatus>;
}

interface NodeSettingDeps {
  readonly store: Pick<AppStateStore, 'get' | 'update'>;
  readonly clients: Pick<ClientFiles, 'nodeRegisterUrl'>;
  readonly logger: Pick<Logger, 'info'>;
  readonly find?: typeof findAppNode;
  readonly writeShim?: typeof writeNodeShim;
}

const nodeInFile = async (file: string): Promise<AppNode> => {
  const node = await probeNode(file);
  if (!node) throw new OfftabError('NODE_NOT_USABLE', "That file isn't Node, or doesn't work.");
  const { path, version } = node;
  if (node.runsTypeScript) return { path, version, source: 'computer' };
  throw new OfftabError(
    'NODE_NOT_USABLE',
    `Offtab can't use Node ${version}. It needs ${OLDEST_NODE} or newer.`,
  );
};

/** The Node for what the user chose. If their file has gone, it's the automatic one. */
export const lookForNode = async ({
  store,
  logger,
  find = findAppNode,
}: Pick<NodeSettingDeps, 'store' | 'logger' | 'find'>): Promise<NodeStatus> => {
  const { nodeChoice: choice, nodeFile } = store.get();
  const usual = { choice, unusableVersion: null, isFileUnusable: false };
  if (choice === 'built-in') return { ...usual, node: builtInNode() };
  if (choice === 'automatic') return { ...usual, ...(await find(logger)) };
  try {
    return { ...usual, node: await nodeInFile(nodeFile ?? '') };
  } catch (error) {
    logger.info("The chosen Node can't be used", error);
    return { ...usual, ...(await find(logger)), isFileUnusable: true };
  }
};

/** `first` is what `lookForNode` found as Offtab started. */
export const createNodeSetting = async (
  first: NodeStatus,
  deps: NodeSettingDeps,
): Promise<NodeSetting> => {
  const { store, clients, logger, writeShim = writeNodeShim } = deps;
  const inTurn = createTurns();
  let status = first;
  let programPath = await writeShim(clients, first.node);

  const look = async (): Promise<NodeStatus> => {
    const found = await lookForNode(deps);
    if (found.node.path !== status.node.path) {
      programPath = await writeShim(clients, found.node);
      logger.info('Apps use another Node', found.node);
    }
    status = found;
    return found;
  };

  return {
    getNode: () => status.node,
    getProgramPath: () => programPath,
    refresh: () => inTurn('node', look),
    choose: (choice) =>
      inTurn('node', () => {
        store.update({ nodeChoice: choice });
        return look();
      }),
    chooseFile: (file) =>
      inTurn('node', async () => {
        await nodeInFile(file);
        store.update({ nodeChoice: 'file', nodeFile: file });
        return look();
      }),
  };
};
