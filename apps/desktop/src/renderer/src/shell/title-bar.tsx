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

const paddingFor = (isMac: boolean, isSidebarCollapsed: boolean): string => {
  if (!isSidebarCollapsed) return 'pl-7';
  // The collapsed sidebar is narrower than the macOS traffic lights.
  return isMac ? 'pl-8' : 'pl-5';
};

/** Breadcrumb and window controls. The whole bar moves the window, apart from its buttons. */
export const TitleBar = ({ platform }: TitleBarProps) => {
  const crumbs = useCrumbs();
  const isSidebarCollapsed = useSidebarStore((state) => state.isCollapsed);
  const setSidebarCollapsed = useSidebarStore((state) => state.setCollapsed);
  const isMac = platform === 'darwin';

  return (
    <header
      className={`drag-region flex h-12 shrink-0 items-center justify-between gap-3 pr-2.5 select-none ${paddingFor(isMac, isSidebarCollapsed)}`}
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
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 truncate">
          {crumbs.map((crumb, index) => (
            <Fragment key={crumbs.slice(0, index + 1).join('/')}>
              {index > 0 && <span aria-hidden="true">/</span>}
              <span className={index === crumbs.length - 1 ? 'font-semibold text-text' : ''}>
                {crumb}
              </span>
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
