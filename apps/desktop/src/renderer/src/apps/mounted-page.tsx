import { OfftabProvider } from '@offtab/app-sdk';
import { useEffect, useState } from 'react';
import type { AppPageSummary, AppSummary } from '../../../shared/app-summary';
import { accentStyleOf } from './accent-style';
import { AppErrorBoundary } from './app-error-boundary';
import { loadEntry, withRevision } from './app-entry';
import type { AppEntry } from './app-entry';
import { IsolatedPage } from './isolated-page';
import { MountHost } from './mount-host';
import { PlainPage } from './plain-page';
import { usePageContext } from './use-page-context';
import { useRestartStore } from './restart-store';
import { useUiRevision } from './use-ui-revision';

interface PageProps {
  readonly app: AppSummary;
  readonly page: AppPageSummary;
}

type Loaded = { readonly entry: AppEntry } | { readonly error: unknown };

interface EntryViewProps {
  readonly app: AppSummary;
  readonly entry: AppEntry;
  readonly portalContainer: HTMLElement;
}

const EntryView = ({ app, entry, portalContainer }: EntryViewProps) => {
  const context = usePageContext(app, portalContainer);
  if (entry.kind === 'mount') return <MountHost mount={entry.mount} context={context} />;
  return (
    <OfftabProvider context={context}>
      <entry.Component />
    </OfftabProvider>
  );
};

interface PageContentProps extends PageProps {
  readonly revision: string;
}

const PageContent = ({ app, page, revision }: PageContentProps) => {
  const [loaded, setLoaded] = useState<Loaded>();
  const { script, mountFunction } = page;

  useEffect(() => {
    let isCurrent = true;
    const load = async (): Promise<void> => {
      try {
        const entry = await loadEntry({ script, mountFunction }, revision);
        if (isCurrent) setLoaded({ entry });
      } catch (error) {
        if (isCurrent) setLoaded({ error });
      }
    };
    void load();
    return () => {
      isCurrent = false;
    };
  }, [script, mountFunction, revision]);

  if (!loaded) return null;
  // Thrown while rendering, so the error boundary shows it.
  if ('error' in loaded) throw loaded.error;

  const { entry } = loaded;
  if (!app.isIsolated) {
    return (
      <PlainPage accentStyle={accentStyleOf(app.chosenColor)}>
        {(portalContainer) => (
          <EntryView app={app} entry={entry} portalContainer={portalContainer} />
        )}
      </PlainPage>
    );
  }
  return (
    <IsolatedPage styles={app.styles.map((url) => withRevision(url, revision))}>
      {(portalContainer) => <EntryView app={app} entry={entry} portalContainer={portalContainer} />}
    </IsolatedPage>
  );
};

/** One of an app's pages. A new page or revision starts from scratch. */
export const MountedPage = ({ app, page }: PageProps) => {
  const name = app.name ?? '';
  const revision = useUiRevision(name);
  const reloadPage = useRestartStore((state) => state.reloadPage);
  if (revision === undefined) return null;

  return (
    <AppErrorBoundary
      key={`${page.script} ${page.route} ${revision}`}
      appName={app.displayName}
      onRetry={() => {
        reloadPage(name);
      }}
    >
      {/* The SDK's tailwind.css looks for this attribute, to keep an app's classes to its page. */}
      <div data-offtab-app={app.name} style={accentStyleOf(app.chosenColor)} className="h-full">
        <PageContent app={app} page={page} revision={revision} />
      </div>
    </AppErrorBoundary>
  );
};
