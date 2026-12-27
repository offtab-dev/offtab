import { loadFonts } from '@offtab/app-sdk';

const createFont = (weight) => ({
  family: 'Focus Timer Metropolis',
  src: new URL(`fonts/metropolis-${weight}.woff2`, import.meta.url).href,
  weight,
});

/** `@font-face` does nothing in an isolated app. Other apps can see the font, so it has its own name. */
export const loadFont = () => loadFonts([createFont('500'), createFont('600')]);
