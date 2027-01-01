import { findDownloads } from './find-downloads';
import type { Downloads } from './find-downloads';

const LATEST_RELEASE = 'https://api.github.com/repos/offtab-dev/offtab/releases/latest';

/** Asks GitHub for the latest release, while the site is built. Visitors' browsers never do. */
export const getDownloads = async (): Promise<Downloads> => {
  // GitHub allows few requests without a token, and CI's computers share an address.
  const token = process.env.GITHUB_TOKEN;
  const headers = new Headers({ Accept: 'application/vnd.github+json' });
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(LATEST_RELEASE, { headers, cache: 'force-cache' });
  if (!response.ok) throw new Error(`GitHub answered ${String(response.status)} for the release`);
  return findDownloads(await response.json());
};
