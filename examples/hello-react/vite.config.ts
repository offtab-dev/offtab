import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'ui',
    lib: { entry: 'src/ui/index.tsx', formats: ['es'], fileName: 'index', cssFileName: 'index' },
    // Offtab provides these when the app runs.
    rolldownOptions: {
      external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client', '@offtab/app-sdk'],
    },
  },
});
