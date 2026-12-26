import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { z } from 'zod';
import probeScript from './python-probe.py?raw';

const execute = promisify(execFile);
const TIMEOUT_MS = 10_000;
const MAX_OUTPUT_BYTES = 65_536;

const pythonSchema = z.object({
  /** The interpreter's full path. */
  path: z.string().min(1),
  /** The environment it belongs to: a venv's folder, for a venv. */
  prefix: z.string(),
  version: z.tuple([z.int(), z.int(), z.int()]),
  /** Compiled packages only work with the same tag, such as `cpython-312 linux-x86_64`. */
  tag: z.string(),
  hasPip: z.boolean(),
});

export type Python = z.infer<typeof pythonSchema>;

/** A program and its arguments, such as `['py', '-3']`. */
export type PythonCommand = readonly [program: string, ...args: string[]];

/** Runs a Python to see whether it works and what it is. `undefined` if it doesn't work. */
export const probePython = async ([program, ...args]: PythonCommand): Promise<
  Python | undefined
> => {
  try {
    // -I ignores Python settings in the environment, and any files where Offtab was started.
    const probe = execute(program, [...args, '-I', '-'], {
      timeout: TIMEOUT_MS,
      killSignal: 'SIGKILL',
      maxBuffer: MAX_OUTPUT_BYTES,
      windowsHide: true,
    });
    // It may exit before it reads the script. `probe` reports that.
    probe.child.stdin?.on('error', () => undefined);
    probe.child.stdin?.end(probeScript);
    return pythonSchema.safeParse(JSON.parse((await probe).stdout)).data;
  } catch {
    return undefined;
  }
};
