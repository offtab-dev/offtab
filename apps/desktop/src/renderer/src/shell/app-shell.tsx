import { Outlet, useLoaderData } from 'react-router';
import { CommandPalette } from '../palette/command-palette';
import { usePalette } from '../palette/use-palette';
import { initTheme } from '../theme/theme';
import { Sidebar } from './sidebar';
import { TitleBar } from './title-bar';
import { useSidebarCollapsed } from './use-sidebar-collapsed';

/** Loaded before the shell first renders, so the layout never jumps. */
export const appShellLoader = async () => {
  const [info, ui] = await Promise.all([
    window.offtab.invoke('app.getInfo'),
    window.offtab.invoke('ui.getState'),
  ]);
  initTheme(ui.theme);
  return { platform: info.platform, isSidebarCollapsed: ui.sidebarCollapsed };
};

export const AppShell = () => {
  const { platform, isSidebarCollapsed } = useLoaderData<typeof appShellLoader>();
  const sidebar = useSidebarCollapsed(isSidebarCollapsed);
  const palette = usePalette(platform);

  return (
    <div className="flex h-full">
      <Sidebar
        platform={platform}
        isCollapsed={sidebar.isCollapsed}
        onCollapse={sidebar.collapse}
        onOpenPalette={palette.open}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TitleBar
          platform={platform}
          isSidebarCollapsed={sidebar.isCollapsed}
          onExpandSidebar={sidebar.expand}
        />
        <main className="min-h-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
      <CommandPalette isOpen={palette.isOpen} onOpenChange={palette.setIsOpen} />
    </div>
  );
};
