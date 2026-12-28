import { defineConfig } from 'vite';

/** Builds the backend into `backend/`, with any packages it uses. */
export default defineConfig({
  build: {
    ssr: 'src/backend/index.ts',
    outDir: 'backend',
    target: 'node24',
    // Offtab provides this when the app runs.
    rolldownOptions: { external: ['offtab'] },
  },
  ssr: { noExternal: true },
});
