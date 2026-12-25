import { OfftabProvider } from '@offtab/app-sdk';
import { useEffect, useState } from 'react';
import type { AppPageSummary, AppSummary } from '../../../shared/app-summary';
import { AppErrorBoundary } from './app-error-boundary';
import { forgetScript, loadEntry } from './app-entry';
import type { AppEntry } from './app-entry';
import { MountHost } from './mount-host';
import { usePageContext } from './use-page-context';

interface PageProps {
  readonly app: AppSummary;
  readonly page: AppPageSummary;
}

type Loaded = { readonly entry: AppEntry } | { readonly error: unknown };

const PageContent = ({ app, page }: PageProps) => {
  const context = usePageContext(app);
  const [loaded, setLoaded] = useState<Loaded>();
  const { script, mountFunction } = page;
  const version = app.version ?? '';

  useEffect(() => {
    let isCurrent = true;
    const load = async (): Promise<void> => {
      try {
        const entry = await loadEntry({ script, mountFunction }, version);
        if (isCurrent) setLoaded({ entry });
      } catch (error) {
        if (isCurrent) setLoaded({ error });
      }
    };
    void load();
    return () => {
      isCurrent = false;
    };
  }, [script, mountFunction, version]);

  if (!loaded) return null;
  // Thrown while rendering, so the error boundary shows it.
  if ('error' in loaded) throw loaded.error;

  const { entry } = loaded;
  if (entry.kind === 'mount') return <MountHost mount={entry.mount} context={context} />;
  return (
    <OfftabProvider context={context}>
      <entry.Component />
    </OfftabProvider>
  );
};

/** One of an app's pages. A new page or version starts from scratch. */
export const MountedPage = ({ app, page }: PageProps) => (
  <AppErrorBoundary
    key={`${page.script} ${page.route} ${app.version ?? ''}`}
    appName={app.displayName}
    onRetry={() => {
      forgetScript(page.script);
    }}
  >
    {/* The SDK's tailwind.css looks for this attribute, to keep an app's classes to its page. */}
    <div data-offtab-app={app.name} className="h-full">
      <PageContent app={app} page={page} />
    </div>
  </AppErrorBoundary>
);
