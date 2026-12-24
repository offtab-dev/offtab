import { Outlet, redirect, useLoaderData } from 'react-router';
import { AppDialogs } from '../apps/app-dialogs';
import { useAppsStore } from '../apps/apps-store';
import { useAppsRefresh } from '../apps/use-apps-refresh';
import { CommandPalette } from '../palette/command-palette';
import { useCoreCommands } from '../palette/use-core-commands';
import { usePaletteShortcut } from '../palette/use-palette-shortcut';
import { initTheme } from '../theme/theme-store';
import { Sidebar } from './sidebar';
import { initSidebar } from './sidebar-store';
import { TitleBar } from './title-bar';

/** Loaded before the shell first renders, so the layout never jumps. */
export const appShellLoader = async () => {
  const [info, ui] = await Promise.all([
    window.offtab.invoke('app.getInfo'),
    window.offtab.invoke('ui.getState'),
    useAppsStore.getState().refresh(),
  ]);
  if (useAppsStore.getState().directory?.state !== 'ready') return redirect('/welcome');

  initTheme(ui.theme);
  initSidebar(ui.sidebarCollapsed);
  return { platform: info.platform };
};

export const AppShell = () => {
  const { platform } = useLoaderData<typeof appShellLoader>();
  usePaletteShortcut(platform);
  useCoreCommands();
  useAppsRefresh();

  return (
    <div className="flex h-full">
      <Sidebar platform={platform} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TitleBar platform={platform} />
        <main className="min-h-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
      <CommandPalette />
      <AppDialogs />
    </div>
  );
};
