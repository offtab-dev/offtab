import { APPS_HOST, SCHEME } from './ui-url';

const APPS = `${SCHEME}://${APPS_HOST}`;

const PRODUCTION_DIRECTIVES = [
  "default-src 'self'",
  `script-src 'self' ${APPS}`,
  `style-src 'self' ${APPS}`,
  `img-src 'self' ${APPS} data:`,
  `font-src 'self' ${APPS}`,
  `connect-src 'self' ${APPS}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
];

export const PRODUCTION_CSP = PRODUCTION_DIRECTIVES.join('; ');

/** Vite's dev server needs an inline React Refresh script, inline styles and a WebSocket. */
export const devCsp = (devServerUrl: string): string => {
  const { host } = new URL(devServerUrl);
  return PRODUCTION_DIRECTIVES.map((directive) => {
    if (/^(?:script|style)-src/.test(directive)) return `${directive} 'unsafe-inline'`;
    if (directive.startsWith('connect-src')) return `${directive} ws://${host}`;
    return directive;
  }).join('; ');
};
