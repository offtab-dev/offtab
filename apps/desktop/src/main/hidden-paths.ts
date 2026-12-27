import { homedir } from 'node:os';
import { join } from 'node:path';
import type { SandboxLevel } from '../shared/sandbox-level';
import { APP_SECRETS_DIR } from './app-data';

/** What each level of the sandbox hides. */
export type HiddenPaths = Readonly<Record<Exclude<SandboxLevel, 'off'>, readonly string[]>>;

const inHome = (paths: readonly string[]): string[] => paths.map((path) => join(homedir(), path));

/**
 * What starts programs for the user on Linux: systemd, and the session's D-Bus. Those programs
 * aren't in the sandbox, so with these an app could read what's hidden.
 */
export const findSessionServices = (env: NodeJS.ProcessEnv): readonly string[] => {
  const folder = env.XDG_RUNTIME_DIR;
  const [, bus] = /unix:path=([^,;]+)/.exec(env.DBUS_SESSION_BUS_ADDRESS ?? '') ?? [];
  const services = folder ? ['systemd', 'at-spi', 'dbus-1', 'bus'] : [];
  const paths = services.map((service) => join(folder ?? '', service));
  return [...new Set(bus === undefined ? paths : [...paths, bus])];
};

/** `auto` leaves what common tools need, such as `~/.ssh` for git. */
export const findHiddenPaths = (): HiddenPaths => {
  const auto = [...inHome(['.gnupg', '.docker', '.azure', '.config/gcloud']), APP_SECRETS_DIR];
  const more = inHome(['.ssh', '.aws', '.kube', '.config/gh']);
  const services = process.platform === 'linux' ? findSessionServices(process.env) : [];
  return { auto, strict: [...auto, ...more, ...services] };
};
