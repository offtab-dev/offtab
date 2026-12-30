/** Where people read about a version and download it. */
export const releasePageOf = (version: string): string =>
  `https://github.com/offtab-dev/offtab/releases/tag/v${encodeURIComponent(version)}`;
