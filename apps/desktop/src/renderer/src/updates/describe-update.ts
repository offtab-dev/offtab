import type { UpdateStatus } from '../../../shared/update-status';

const TIME = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });

export interface UpdateDescription {
  readonly text?: string;
  /** A newer version, which has a page to read. */
  readonly newVersion?: string;
  readonly button: string;
  /** What the button does. Without one, it's off. */
  readonly action?: 'check' | 'install' | 'download';
}

const CHECK = 'Check for updates';
const RESTART = 'Restart to update';

const describeCheckedAt = (checkedAt: number | null): Pick<UpdateDescription, 'text'> =>
  checkedAt === null ? {} : { text: `Up to date. Checked at ${TIME.format(checkedAt)}.` };

/** What to say about updates, and what the user can do. Nothing if this Offtab has none. */
export const describeUpdate = (status: UpdateStatus): UpdateDescription | undefined => {
  switch (status.state) {
    case 'off':
      return undefined;
    case 'idle':
      return { ...describeCheckedAt(status.checkedAt), button: CHECK, action: 'check' };
    case 'checking':
      return { text: 'Checking for updates…', button: CHECK };
    case 'downloading':
      return { text: `Downloading version ${status.version}…`, button: CHECK };
    case 'ready': {
      const { version } = status;
      const text = `Version ${version} is ready.`;
      return { text, newVersion: version, button: RESTART, action: 'install' };
    }
    case 'installing':
      return { text: 'Stopping your apps…', button: RESTART };
    case 'available': {
      const { version } = status;
      const text = `Version ${version} is available.`;
      return { text, newVersion: version, button: 'Download', action: 'download' };
    }
    case 'failed':
      return { text: "Couldn't check for updates.", button: 'Try again', action: 'check' };
  }
};
