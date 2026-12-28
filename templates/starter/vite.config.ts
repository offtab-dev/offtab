import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/** Builds the page into `ui/`. */
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Some packages read this. Vite leaves it alone when it builds a library.
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    outDir: 'ui',
    lib: { entry: { index: 'src/ui/index.tsx' }, formats: ['es'], cssFileName: 'index' },
    // Offtab provides these when the app runs.
    rolldownOptions: {
      external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client', '@offtab/app-sdk'],
    },
  },
});
