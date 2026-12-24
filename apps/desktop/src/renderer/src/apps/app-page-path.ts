/** Where one of an app's pages is in Offtab. `route` comes from its manifest. */
export const appPagePath = (name: string, route = '/'): string =>
  `/apps/${name}${route === '/' ? '' : route}`;
