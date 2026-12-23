import { Outlet, useLoaderData } from 'react-router';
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
  ]);
  initTheme(ui.theme);
  initSidebar(ui.sidebarCollapsed);
  return { platform: info.platform };
};

export const AppShell = () => {
  const { platform } = useLoaderData<typeof appShellLoader>();
  usePaletteShortcut(platform);
  useCoreCommands();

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
    </div>
  );
};
