import { TITLE } from './title.ts';

/** Without React. */
export const mount = (element: HTMLElement): void => {
  element.textContent = `${TITLE} settings`;
};
