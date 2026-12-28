import { text } from './text.js';

/** How many times the page has opened since this file was loaded. */
let opened = 0;

/** Its text and stylesheet are in other files, which Offtab must load again too. */
export const mount = (element) => {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('style.css', import.meta.url).href;
  document.head.append(link);

  const heading = document.createElement('h1');
  heading.className = 'live';
  heading.textContent = text;
  opened += 1;
  heading.title = `Opened ${opened}`;
  element.append(heading);
};
