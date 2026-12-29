import { chmod, copyFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, join } from 'node:path';
import { Arch } from 'electron-builder';
import type { AfterPackContext } from 'electron-builder';

const EXECUTABLE = 0o755;

const findProgram = (platform: string, arch: string): string => {
  const esbuild = createRequire(import.meta.url).resolve('esbuild');
  const program = platform === 'win32' ? 'esbuild.exe' : 'bin/esbuild';
  try {
    return createRequire(esbuild).resolve(`@esbuild/${platform}-${arch}/${program}`);
  } catch (cause) {
    const message = `esbuild for ${platform} ${arch} isn't installed. Run "pnpm install --cpu=${arch}".`;
    throw new Error(message, { cause });
  }
};

/** Puts esbuild beside the app. It can't start from inside the app's archive. */
const addEsbuild = async ({
  appOutDir,
  arch,
  electronPlatformName,
  packager,
}: AfterPackContext): Promise<void> => {
  const program = findProgram(electronPlatformName, Arch[arch]);
  const target = join(packager.getResourcesDir(appOutDir), basename(program));
  await copyFile(program, target);
  await chmod(target, EXECUTABLE);
};

export default addEsbuild;
