import type { Page } from '@playwright/test';
import { appPagePath } from '../src/shared/app-page-path';

/** A link in the sidebar. An app's tile on Manage apps is a link with the same name. */
export const sidebarLink = (window: Page, name: string) =>
  window.getByRole('navigation', { name: 'Main' }).getByRole('link', { name });

/** Goes to Offtab's page about an app. */
export const openDetails = async (window: Page, displayName: string): Promise<void> => {
  await sidebarLink(window, 'Manage apps').click();
  await window.getByRole('listitem').getByRole('link', { name: displayName }).click();
};

/** Goes to one of an app's pages, for test apps that don't link to it. */
export const openAppPage = async (window: Page, name: string, route: string): Promise<void> => {
  await window.goto(new URL(`#${appPagePath(name, route)}`, window.url()).href);
};
