import type { Logger } from './logger';

/** Property names inside React 19, and 18 and older. Minifying doesn't change them. */
const REACT_INTERNALS = [
  '__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE',
  '__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED',
];

/**
 * Warns once per app that contains its own React. Such an app still works through `mount()`, but
 * hooks fail in a component that Offtab renders with its own copy.
 */
export const createBundledReactCheck = (logger: Logger) => {
  const warned = new Set<string>();

  return (appName: string, file: string, content: Buffer): void => {
    if (warned.has(appName) || !/\.m?js$/.test(file)) return;
    if (!REACT_INTERNALS.some((name) => content.includes(name))) return;
    warned.add(appName);
    logger.warn("This app bundles its own React. Leave 'react' and 'react-dom' external.", {
      app: appName,
      file,
    });
  };
};
