import type { BackendStatus } from '../../../shared/backend-status';
import type { BackendAction } from './backends-store';

interface StatusDescription {
  readonly label: string;
  readonly tone: 'neutral' | 'ok' | 'warn' | 'danger';
  /** What the user can do about it. */
  readonly actions: readonly BackendAction[];
}

export const STATUS_DESCRIPTIONS: Readonly<Record<BackendStatus, StatusDescription>> = {
  starting: { label: 'Starting', tone: 'warn', actions: ['restart', 'stop'] },
  running: { label: 'Running', tone: 'ok', actions: ['restart', 'stop'] },
  failing: { label: 'Failing', tone: 'danger', actions: ['restart', 'stop'] },
  stopping: { label: 'Stopping', tone: 'neutral', actions: [] },
  stopped: { label: 'Stopped', tone: 'neutral', actions: ['start'] },
  'needs-review': { label: 'Needs review', tone: 'warn', actions: [] },
};

export const ACTION_LABELS: Readonly<Record<BackendAction, string>> = {
  start: 'Start',
  stop: 'Stop',
  restart: 'Restart',
};
