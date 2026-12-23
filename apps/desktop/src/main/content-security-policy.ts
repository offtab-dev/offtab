const PRODUCTION_DIRECTIVES = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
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
    if (directive.startsWith('script-src')) return "script-src 'self' 'unsafe-inline'";
    if (directive.startsWith('style-src')) return "style-src 'self' 'unsafe-inline'";
    if (directive.startsWith('connect-src')) return `connect-src 'self' ws://${host}`;
    return directive;
  }).join('; ');
};
