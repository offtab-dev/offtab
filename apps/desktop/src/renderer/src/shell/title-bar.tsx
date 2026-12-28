import { PanelLeft } from 'lucide-react';
import { Fragment } from 'react';
import { IconButton } from './icon-button';
import { RestartButton } from './restart-button';
import { useCrumbs } from './route-handle';
import { useSidebarStore } from './sidebar-store';
import { WindowControls } from './window-controls';

interface TitleBarProps {
  readonly platform: string;
}

/** Breadcrumb and window controls. The whole bar moves the window, apart from its buttons. */
export const TitleBar = ({ platform }: TitleBarProps) => {
  const crumbs = useCrumbs();
  const isSidebarCollapsed = useSidebarStore((state) => state.isCollapsed);
  const setSidebarCollapsed = useSidebarStore((state) => state.setCollapsed);
  const isMac = platform === 'darwin';
  // The collapsed sidebar is narrower than the macOS traffic lights.
  const clearsTrafficLights = isMac && isSidebarCollapsed;

  return (
    <header
      className={`drag-region flex h-10 select-none shrink-0 items-center justify-between gap-3 border-b border-line pr-1.5 ${
        clearsTrafficLights ? 'pl-8' : 'pl-4'
      }`}
    >
      <div className="flex min-w-0 items-center gap-1.5 text-muted">
        {isSidebarCollapsed && (
          <IconButton
            label="Expand sidebar"
            onClick={() => {
              setSidebarCollapsed(false);
            }}
          >
            <PanelLeft size={16} aria-hidden="true" />
          </IconButton>
        )}
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 truncate">
          {crumbs.map((crumb, index) => (
            <Fragment key={crumbs.slice(0, index + 1).join('/')}>
              {index > 0 && <span aria-hidden="true">/</span>}
              <span className={index === crumbs.length - 1 ? 'text-text' : ''}>{crumb}</span>
            </Fragment>
          ))}
        </nav>
      </div>
      <div className="flex items-center gap-2">
        <RestartButton />
        {!isMac && <WindowControls />}
      </div>
    </header>
  );
};
