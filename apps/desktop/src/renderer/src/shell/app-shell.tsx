import { useCallback, useState } from 'react';
import { Outlet, useLoaderData } from 'react-router';
import { CommandPalette } from '../palette/command-palette';
import { useCoreCommands } from '../palette/use-core-commands';
import { usePaletteShortcut } from '../palette/use-palette-shortcut';
import { initTheme } from '../theme/theme';
import { Sidebar } from './sidebar';
import { TitleBar } from './title-bar';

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
  const { platform, isSidebarCollapsed: initiallyCollapsed } =
    useLoaderData<typeof appShellLoader>();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(initiallyCollapsed);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const togglePalette = useCallback(() => {
    setIsPaletteOpen((isOpen) => !isOpen);
  }, []);
  usePaletteShortcut(platform, togglePalette);
  useCoreCommands();

  const setCollapsed = (collapsed: boolean) => {
    setIsSidebarCollapsed(collapsed);
    void window.offtab.invoke('ui.setSidebarCollapsed', { collapsed });
  };

  return (
    <div className="flex h-full">
      <Sidebar
        platform={platform}
        isCollapsed={isSidebarCollapsed}
        onCollapse={() => {
          setCollapsed(true);
        }}
        onOpenPalette={() => {
          setIsPaletteOpen(true);
        }}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TitleBar
          platform={platform}
          isSidebarCollapsed={isSidebarCollapsed}
          onExpandSidebar={() => {
            setCollapsed(false);
          }}
        />
        <main className="min-h-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
      <CommandPalette isOpen={isPaletteOpen} onOpenChange={setIsPaletteOpen} />
    </div>
  );
};
