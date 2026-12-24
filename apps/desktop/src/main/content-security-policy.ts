import { createHash } from 'node:crypto';
import { IMPORT_MAP } from '../shared/shared-modules';
import { APPS_HOST, SCHEME } from './ui-url';

const APPS = `${SCHEME}://${APPS_HOST}`;

const DIRECTIVES = [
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

const importMapHash = createHash('sha256').update(IMPORT_MAP).digest('base64');

/** The page's import map is its only inline script. */
export const PRODUCTION_CSP = DIRECTIVES.map((directive) =>
  directive.startsWith('script-src') ? `${directive} 'sha256-${importMapHash}'` : directive,
).join('; ');

/** Vite's dev server needs an inline React Refresh script, inline styles and a WebSocket. */
export const devCsp = (devServerUrl: string): string => {
  const { host } = new URL(devServerUrl);
  return DIRECTIVES.map((directive) => {
    if (/^(?:script|style)-src/.test(directive)) return `${directive} 'unsafe-inline'`;
    if (directive.startsWith('connect-src')) return `${directive} ws://${host}`;
    return directive;
  }).join('; ');
};
