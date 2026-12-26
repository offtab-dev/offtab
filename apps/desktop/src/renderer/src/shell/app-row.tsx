import { useState } from 'react';
import { useMatch } from 'react-router';
import { AppGlyph } from '../apps/app-glyph';
import { appPagePath } from '../../../shared/app-page-path';
import { useNavBadgeStore } from '../apps/nav-badge-store';
import { BackendDot } from '../backends/backend-dot';
import { useNotificationsStore } from '../notifications/notifications-store';
import { unreadIds } from '../notifications/unread-ids';
import { AppRowMenu } from './app-row-menu';
import type { SidebarApp } from './group-apps';
import { NavBadge } from './nav-badge';
import { NavItem } from './nav-item';

const ICON_SIZE = 16;

interface AppRowProps {
  readonly app: SidebarApp;
  readonly isCollapsed: boolean;
}

/** Links to each page of the open app, when it has more than one. */
const PageLinks = ({ app }: { readonly app: SidebarApp }) => {
  const isOpen = useMatch('/apps/:name/*')?.params.name === app.name;
  const { pages } = app.summary;
  if (!isOpen || pages.length <= 1) return null;
  return pages.map(({ route, label }) => (
    <NavItem key={route} to={appPagePath(app.name, route)} label={label} isCollapsed={false} />
  ));
};

/** The badge an app sets for itself, or else how many of its notifications are unread. */
const useBadgeCount = (name: string): number => {
  const ownCount = useNavBadgeStore((state) => state.badges.get(name));
  const unreadCount = useNotificationsStore((state) => unreadIds(state.notifications, name).length);
  return ownCount ?? unreadCount;
};

/** An app's link. Its menu opens from the button, or with a right-click. */
export const AppRow = ({ app, isCollapsed }: AppRowProps) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const count = useBadgeCount(app.name);
  const { displayName, icon } = app.summary;

  return (
    <>
      <div
        className="group relative"
        onContextMenu={(event) => {
          event.preventDefault();
          setIsMenuOpen(true);
        }}
      >
        <NavItem
          to={appPagePath(app.name)}
          label={displayName}
          icon={<AppGlyph name={icon} size={ICON_SIZE} />}
          isCollapsed={isCollapsed}
          badge={
            <>
              {count > 0 && <NavBadge count={count} isCollapsed={isCollapsed} />}
              <BackendDot appName={app.name} isCollapsed={isCollapsed} />
            </>
          }
        />
        <AppRowMenu
          app={app.summary}
          isCollapsed={isCollapsed}
          isOpen={isMenuOpen}
          onOpenChange={setIsMenuOpen}
        />
      </div>
      {!isCollapsed && <PageLinks app={app} />}
    </>
  );
};
