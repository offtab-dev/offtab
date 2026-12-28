import type { BackendStatus } from '../../../shared/backend-status';

interface StatusDescription {
  readonly label: string;
  readonly tone: 'neutral' | 'ok' | 'warn' | 'danger';
}

export const STATUS_DESCRIPTIONS: Readonly<Record<BackendStatus, StatusDescription>> = {
  starting: { label: 'Starting', tone: 'warn' },
  running: { label: 'Running', tone: 'ok' },
  failing: { label: 'Failing', tone: 'danger' },
  stopping: { label: 'Stopping', tone: 'neutral' },
  'needs-review': { label: 'Needs review', tone: 'warn' },
};
