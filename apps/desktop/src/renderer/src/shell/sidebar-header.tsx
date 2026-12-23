import { PanelLeft } from 'lucide-react';
import { IconButton } from './icon-button';
import { Logo } from './logo';

interface SidebarHeaderProps {
  readonly isMac: boolean;
  readonly isCollapsed: boolean;
  readonly onCollapse: () => void;
}

export const SidebarHeader = ({ isMac, isCollapsed, onCollapse }: SidebarHeaderProps) => {
  // Drags the window. On macOS, the traffic lights sit at its left end.
  return (
    <div
      className={`drag-region mb-2 flex h-10 shrink-0 items-center ${
        isCollapsed ? 'justify-center' : `justify-between pr-0.5 ${isMac ? 'pl-17' : 'pl-2.5'}`
      }`}
    >
      {!(isMac && isCollapsed) && (
        <div className="flex items-center gap-2 text-[15px] font-semibold">
          <Logo />
          {!isCollapsed && <span>Offtab</span>}
        </div>
      )}
      {!isCollapsed && (
        <IconButton label="Collapse sidebar" onClick={onCollapse}>
          <PanelLeft size={16} aria-hidden="true" />
        </IconButton>
      )}
    </div>
  );
};
