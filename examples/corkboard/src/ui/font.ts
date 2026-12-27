import { loadFonts } from '@offtab/app-sdk';

/** `@font-face` does nothing in an isolated app. Other apps can see the font, so it has its own name. */
export const loadFont = () =>
  loadFonts([
    {
      family: 'Corkboard Crayon',
      src: new URL(/* @vite-ignore */ 'fonts/crayon-libre.woff2', import.meta.url).href,
    },
  ]);
