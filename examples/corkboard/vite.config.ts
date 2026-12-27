import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The menu's package reads this, and there's no `process` in a page.
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    outDir: 'ui',
    lib: {
      entry: { index: 'src/ui/index.tsx', settings: 'src/ui/settings.tsx' },
      formats: ['es'],
      cssFileName: 'index',
    },
    // Offtab provides these when the app runs.
    rolldownOptions: {
      external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client', '@offtab/app-sdk'],
    },
  },
});
