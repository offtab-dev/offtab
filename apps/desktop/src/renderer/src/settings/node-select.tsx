import { SettingsSelect } from '@offtab/app-sdk';
import { useEffect, useState } from 'react';
import type { NodeStatus } from '../../../shared/node-status';
import { describeNodeStatus } from './describe-node';
import { useAction } from './use-action';

/** Opens a file picker, so it's never the choice itself. */
const BROWSE = 'browse';
const OPTIONS = [
  { value: 'automatic', label: 'Automatic' },
  { value: 'built-in', label: 'Built-in' },
];
const CHOSEN_FILE = { value: 'file', label: 'Chosen file' };
const CHOOSE_FILE = { value: BROWSE, label: 'Choose a file…' };

const optionsFor = (status: NodeStatus | undefined) =>
  status?.choice === 'file' ? [...OPTIONS, CHOSEN_FILE, CHOOSE_FILE] : [...OPTIONS, CHOOSE_FILE];

const requestStatus = (value: string): Promise<NodeStatus> => {
  if (value === BROWSE) return window.offtab.invoke('node.chooseFile');
  const choice = value === 'built-in' ? 'built-in' : 'automatic';
  return window.offtab.invoke('node.choose', { choice });
};

export const NodeSelect = () => {
  const [status, setStatus] = useState<NodeStatus>();
  const [hasChanged, setHasChanged] = useState(false);
  const { isBusy, problem, run } = useAction();

  useEffect(() => {
    const load = async (): Promise<void> => {
      setStatus(await window.offtab.invoke('node.getStatus'));
    };
    void load();
  }, []);

  const change = async (value: string): Promise<void> => {
    const next = await requestStatus(value);
    if (next.node.path !== status?.node.path) setHasChanged(true);
    setStatus(next);
  };

  return (
    <SettingsSelect
      label="Node"
      description={
        <>
          {status ? describeNodeStatus(status) : 'Looking for Node…'}
          {hasChanged && <span className="block">Programs that are running keep the old one.</span>}
          {problem !== undefined && (
            <span role="alert" className="block text-danger">
              {problem}
            </span>
          )}
        </>
      }
      value={status?.choice ?? 'automatic'}
      options={optionsFor(status)}
      disabled={isBusy || status === undefined}
      onChange={(value) => void run(() => change(value))}
    />
  );
};
