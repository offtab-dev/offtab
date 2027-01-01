import type { Page } from '@playwright/test';
import type { OfftabApi } from '../src/preload';
import { expect } from './fixtures';

/** Waits until an app's backend is running. Offtab only shows a dot when it isn't. */
export const waitForBackend = async (window: Page, appName: string): Promise<void> => {
  // Also tries again when the window is still loading.
  await expect(async () => {
    const { statuses } = await window.evaluate(() => {
      const { offtab } = globalThis as unknown as { offtab: OfftabApi };
      return offtab.invoke('backends.getStatuses');
    });
    expect(statuses[appName]).toBe('running');
  }).toPass({ timeout: 15_000 });
};
