import { PanelLeft } from 'lucide-react';
import { IconButton } from './icon-button';
import { Logo } from './logo';
import { useSidebarStore } from './sidebar-store';

interface SidebarHeaderProps {
  readonly isMac: boolean;
  readonly isCollapsed: boolean;
}

export const SidebarHeader = ({ isMac, isCollapsed }: SidebarHeaderProps) => {
  const setCollapsed = useSidebarStore((state) => state.setCollapsed);
  // Drags the window. On macOS, the traffic lights sit at its left end.
  return (
    <div
      className={`drag-region flex shrink-0 items-center ${isMac ? 'h-12' : 'h-16'} ${
        isCollapsed ? 'justify-center' : `justify-between ${isMac ? 'pl-17' : 'pl-2'}`
      }`}
    >
      {!(isMac && isCollapsed) && (
        <div className="flex items-center gap-2.5 text-lg font-bold">
          <Logo />
          {!isCollapsed && <span>Offtab</span>}
        </div>
      )}
      {!isCollapsed && (
        <IconButton
          label="Collapse sidebar"
          onClick={() => {
            setCollapsed(true);
          }}
        >
          <PanelLeft size={16} aria-hidden="true" />
        </IconButton>
      )}
    </div>
  );
};
