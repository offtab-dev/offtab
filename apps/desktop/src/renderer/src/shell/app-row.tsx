import { useState } from 'react';
import { AppGlyph } from '../apps/app-glyph';
import { AppRowMenu } from './app-row-menu';
import type { SidebarApp } from './group-apps';
import { NavItem } from './nav-item';

const ICON_SIZE = 16;

interface AppRowProps {
  readonly app: SidebarApp;
  readonly isCollapsed: boolean;
}

/** An app's link. Its menu opens from the button, or with a right-click. */
export const AppRow = ({ app, isCollapsed }: AppRowProps) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { displayName, icon } = app.summary;

  return (
    <div
      className="group relative"
      onContextMenu={(event) => {
        event.preventDefault();
        setIsMenuOpen(true);
      }}
    >
      <NavItem
        to={`/apps/${app.name}`}
        label={displayName}
        icon={<AppGlyph name={icon} size={ICON_SIZE} />}
        isCollapsed={isCollapsed}
      />
      <AppRowMenu
        app={app.summary}
        isCollapsed={isCollapsed}
        isOpen={isMenuOpen}
        onOpenChange={setIsMenuOpen}
      />
    </div>
  );
};
