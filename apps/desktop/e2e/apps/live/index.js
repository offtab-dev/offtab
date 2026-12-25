import { text } from './text.js';

/** Its text and stylesheet are in other files, which Offtab must load again too. */
export const mount = (element) => {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('style.css', import.meta.url).href;
  document.head.append(link);

  const heading = document.createElement('h1');
  heading.className = 'live';
  heading.textContent = text;
  element.append(heading);
};
