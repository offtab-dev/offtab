/** Offtab's page about an app. Uses the folder, because a broken app may have no name. */
export const manageAppPath = (folder: string): string => `/manage/${encodeURIComponent(folder)}`;
