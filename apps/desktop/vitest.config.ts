import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Vitest empties stylesheets otherwise, even ones imported as text.
  test: { css: true },
});
