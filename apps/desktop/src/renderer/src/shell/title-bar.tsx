import { PanelLeft } from 'lucide-react';
import { Fragment } from 'react';
import { IconButton } from './icon-button';
import { useCrumbs } from './route-handle';
import { WindowControls } from './window-controls';

interface TitleBarProps {
  readonly platform: string;
  readonly isSidebarCollapsed: boolean;
  readonly onExpandSidebar: () => void;
}

/** Breadcrumb and window controls. The whole bar moves the window, apart from its buttons. */
export const TitleBar = ({ platform, isSidebarCollapsed, onExpandSidebar }: TitleBarProps) => {
  const crumbs = useCrumbs();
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
          <IconButton label="Expand sidebar" onClick={onExpandSidebar}>
            <PanelLeft size={16} aria-hidden="true" />
          </IconButton>
        )}
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 truncate">
          {crumbs.map((crumb, index) => (
            <Fragment key={crumb}>
              {index > 0 && <span aria-hidden="true">/</span>}
              <span className={index === crumbs.length - 1 ? 'text-text' : ''}>{crumb}</span>
            </Fragment>
          ))}
        </nav>
      </div>
      {!isMac && <WindowControls />}
    </header>
  );
};
