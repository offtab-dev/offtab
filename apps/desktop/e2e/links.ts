import type { Page } from '@playwright/test';

/** A link in the sidebar. An app's tile on Manage apps is a link with the same name. */
export const sidebarLink = (window: Page, name: string) =>
  window.getByRole('navigation', { name: 'Main' }).getByRole('link', { name });

/** Goes to Offtab's page about an app. */
export const openDetails = async (window: Page, displayName: string): Promise<void> => {
  await sidebarLink(window, 'Manage apps').click();
  await window.getByRole('listitem').getByRole('link', { name: displayName }).click();
};
