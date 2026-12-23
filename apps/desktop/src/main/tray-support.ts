import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const CHECK_TIMEOUT_MS = 2000;

/**
 * Whether the desktop can show tray icons. On Linux, Electron's tray needs a StatusNotifier host
 * on D-Bus, which stock GNOME doesn't have. macOS and Windows always have one.
 */
export const canShowTrayIcon = async (): Promise<boolean> => {
  if (process.platform !== 'linux') return true;
  try {
    const { stdout } = await run(
      'gdbus',
      [
        'call',
        '--session',
        '--dest',
        'org.freedesktop.DBus',
        '--object-path',
        '/org/freedesktop/DBus',
        '--method',
        'org.freedesktop.DBus.NameHasOwner',
        'org.kde.StatusNotifierWatcher',
      ],
      { timeout: CHECK_TIMEOUT_MS },
    );
    return stdout.includes('true');
  } catch {
    return false;
  }
};
