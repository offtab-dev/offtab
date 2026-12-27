import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'electron-vite';
import { sharedModulesPlugin } from './shared-modules-plugin';

export default defineConfig({
  main: {
    // Bundles packages too, so the installed app has no `node_modules`.
    build: { externalizeDeps: false, license: { fileName: 'licences.md' } },
  },
  preload: {
    build: {
      // Sandboxed preload scripts must be CommonJS.
      rolldownOptions: { output: { format: 'cjs', entryFileNames: '[name].cjs' } },
    },
  },
  renderer: {
    build: { license: { fileName: 'licences.md' } },
    plugins: [react(), tailwindcss(), sharedModulesPlugin()],
  },
});
