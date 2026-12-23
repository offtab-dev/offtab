import { app, shell } from 'electron';

const EXTERNAL_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

const isExternalLink = (url: string): boolean => {
  return URL.canParse(url) && EXTERNAL_PROTOCOLS.has(new URL(url).protocol);
};

const openExternally = (url: string): void => {
  if (isExternalLink(url)) void shell.openExternal(url);
};

/**
 * Keeps every window on Offtab's own pages. In-window navigation to anywhere else and new
 * windows are blocked; http, https and mailto links open in the default browser instead.
 */
export const guardNavigation = (isAllowedUrl: (url: string) => boolean): void => {
  app.on('web-contents-created', (_event, contents) => {
    const blockUnlessAllowed = (event: Electron.Event, url: string): void => {
      if (isAllowedUrl(url)) return;
      event.preventDefault();
      openExternally(url);
    };
    contents.on('will-navigate', blockUnlessAllowed);
    contents.on('will-redirect', blockUnlessAllowed);
    contents.setWindowOpenHandler(({ url }) => {
      openExternally(url);
      return { action: 'deny' };
    });
  });
};
