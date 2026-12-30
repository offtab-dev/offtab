import { CircleArrowDown } from 'lucide-react';
import { NavButton } from '../shell/nav-item';
import { useUpdatesStore } from './updates-store';

const ICON = <CircleArrowDown size={16} aria-hidden="true" />;

/** Installs or downloads an update. Nothing until there is one. */
export const UpdateButton = ({ isCollapsed }: { readonly isCollapsed: boolean }) => {
  const state = useUpdatesStore(({ status }) => status.state);
  const { install, download } = useUpdatesStore();
  if (state === 'installing') {
    return <NavButton label="Updating…" icon={ICON} isCollapsed={isCollapsed} disabled />;
  }
  if (state === 'available') {
    return (
      <NavButton
        label="Download update"
        icon={ICON}
        isCollapsed={isCollapsed}
        isAccented
        onClick={download}
      />
    );
  }
  if (state !== 'ready') return null;
  return (
    <NavButton
      label="Restart to update"
      icon={ICON}
      isCollapsed={isCollapsed}
      isAccented
      onClick={() => void install()}
    />
  );
};
