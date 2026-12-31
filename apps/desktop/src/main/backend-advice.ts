import { readLogTail } from './app-log-reader';

const MADE_FOR_ANOTHER_NODE = 'was compiled against a different Node.js version';

/** What the user can do about a backend that just failed, if its log shows why. */
export const adviseOnFailure = async (
  logFile: string,
  startLine: string,
): Promise<string | undefined> => {
  const { text } = await readLogTail(logFile, null);
  const sinceStart = text?.slice(text.lastIndexOf(startLine)) ?? '';
  if (!sinceStart.includes(MADE_FOR_ANOTHER_NODE)) return undefined;
  return 'A package was installed with another version of Node. Delete node_modules, then choose Restart.';
};
