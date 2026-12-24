import { redirect, useLoaderData } from 'react-router';
import { WindowControls } from '../shell/window-controls';
import { initTheme } from '../theme/theme-store';
import { AppsDirectoryForm } from './apps-directory-form';

export const welcomeLoader = async () => {
  const [info, ui, { state, path }] = await Promise.all([
    window.offtab.invoke('app.getInfo'),
    window.offtab.invoke('ui.getState'),
    window.offtab.invoke('appsDirectory.getStatus'),
  ]);
  if (state === 'ready') return redirect('/apps');

  initTheme(ui.theme);
  return { platform: info.platform, isMissing: state === 'missing', path };
};

const FirstRunIntro = () => (
  <>
    <h1 className="m-0 text-2xl font-semibold">Welcome to Offtab</h1>
    <p className="m-0 text-sm text-muted">
      Choose a folder for your apps. Offtab creates the folder if it doesn’t exist.
    </p>
  </>
);

const MissingIntro = () => (
  <>
    <h1 className="m-0 text-2xl font-semibold">Your apps directory is missing</h1>
    <p className="m-0 text-sm text-muted">
      Offtab can’t find the folder below. It may have been moved or deleted, or be on a drive that
      isn’t connected. Create it again, or choose another folder.
    </p>
  </>
);

/** Shown instead of the shell until Offtab has an apps directory. */
export const WelcomePage = () => {
  const { platform, isMissing, path } = useLoaderData<typeof welcomeLoader>();

  return (
    <div className="flex h-full flex-col">
      <header className="drag-region flex h-10 shrink-0 items-center justify-end pr-1.5">
        {platform !== 'darwin' && <WindowControls />}
      </header>
      <main className="flex min-h-0 flex-1 overflow-y-auto px-4 pt-6 pb-16">
        <div className="m-auto flex w-130 max-w-full flex-col gap-6">
          <div className="flex flex-col gap-3">
            {isMissing ? <MissingIntro /> : <FirstRunIntro />}
          </div>
          <AppsDirectoryForm initialPath={path} isMissing={isMissing} />
        </div>
      </main>
    </div>
  );
};
