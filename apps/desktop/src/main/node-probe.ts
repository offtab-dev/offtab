import { execFile } from 'node:child_process';
import { homedir } from 'node:os';
import { promisify } from 'node:util';
import { z } from 'zod';
import findNvmNodeScript from './find-nvm-node.sh?raw';
import probeScript from './node-probe-script.mts?raw';

const execute = promisify(execFile);
const OPTIONS = {
  // A busy computer can take many seconds. Giving up too soon means apps get another Node.
  timeout: 15_000,
  killSignal: 'SIGKILL',
  maxBuffer: 65_536,
  windowsHide: true,
} as const;

const nodeSchema = z.object({
  /** The program itself, even if a version manager's stand-in started it. */
  path: z.string().min(1),
  /** Such as `24.14.0`. */
  version: z.string().min(1),
  /** Whether it can run a `.ts` file, as Offtab's own loader is one. Needs 22.18 or newer. */
  runsTypeScript: z.boolean(),
});

export type ProbedNode = z.infer<typeof nodeSchema>;

/** Runs a Node to see whether it works and what it is. `undefined` if it doesn't work. */
export const probeNode = async (program: string): Promise<ProbedNode | undefined> => {
  try {
    // Version managers choose by folder, so this asks for the user's usual one.
    const probe = execute(program, ['-'], { ...OPTIONS, cwd: homedir() });
    // It may exit before it reads the script. `probe` reports that.
    probe.child.stdin?.on('error', () => undefined);
    probe.child.stdin?.end(probeScript);
    return nodeSchema.safeParse(JSON.parse((await probe).stdout)).data;
  } catch {
    return undefined;
  }
};

/** Asks nvm for the path of its default Node. `undefined` if there's no nvm, or no default. */
export const findNvmNode = async (nvmFile: string): Promise<string | undefined> => {
  try {
    const { stdout } = await execute('bash', ['-c', findNvmNodeScript, 'bash', nvmFile], OPTIONS);
    return stdout.trim() || undefined;
  } catch {
    return undefined;
  }
};
