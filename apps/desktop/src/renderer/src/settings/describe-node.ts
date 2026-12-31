import { OLDEST_NODE } from '../../../shared/node-status';
import type { NodeStatus } from '../../../shared/node-status';

/** What Offtab's settings say about the Node for apps. */
export const describeNodeStatus = ({
  node: { path, version, source },
  unusableVersion,
  isFileUnusable,
}: NodeStatus): string => {
  const names = {
    nvm: `Node ${version} from nvm`,
    computer: `Node ${version} at ${path}`,
    'built-in': `Built-in Node ${version}`,
  };
  const name = names[source];
  if (isFileUnusable) return `The chosen file can't be used. Using this instead: ${name}`;
  if (unusableVersion === null) return name;
  return `${name}. Yours is ${unusableVersion}, and Offtab needs ${OLDEST_NODE} or newer.`;
};
