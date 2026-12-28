# Use React

A page can be a React component. Export it as the default, and Offtab renders it:

```jsx
import { useState } from 'react';

const Counter = () => {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>Count: {count}</button>;
};

export default Counter;
```

JSX needs a build step. Your `app.json` points at the file it makes, such as `ui/index.js`.

## Start from the template

This makes an app in TypeScript and React, with a page and a backend. Run it in a copy of Offtab's
source, after `pnpm install` there:

```sh
pnpm new-app rain-check
```

It puts the app in your apps folder, installs its packages and builds it. Then turn it on in **Manage
apps**. To put it somewhere else, add `--to` and a folder.

The app's `README.md` says what each file is for, and how to build it after an edit. Its `AGENTS.md`
teaches AI tools, such as Claude Code or Cursor, to write Offtab apps. The
[Hello React example](../examples/hello-react) also has a Settings page and notifications.

The rest of this page explains how to set up an app by hand.

## Leave React out of your bundle

Mark these as **external** in your build, so your app uses Offtab's copy (React 19):

- `react`
- `react/jsx-runtime`
- `react-dom`
- `react-dom/client`
- `@offtab/app-sdk`, if you use the [SDK](app-sdk.md)

**Why:** each copy of React keeps its own note of which component it's drawing. `useState` reads that
note. If Offtab's React draws your component but `useState` comes from your copy, the note is empty,
and you get an error such as `Cannot read properties of null (reading 'useState')`.

A component without hooks may still work, so you might not notice until you add one. Offtab writes a
warning in `~/.offtab/logs/main.log` when an app contains its own React.

## Build with Vite

Install the tools:

```sh
npm install --save-dev vite @vitejs/plugin-react react react-dom
```

Put your component in `src/index.jsx`, and this in `vite.config.mjs`:

```js
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // Some packages read this. Vite leaves it alone when it builds a library.
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    outDir: 'ui',
    lib: { entry: 'src/index.jsx', formats: ['es'], fileName: () => 'index.js' },
    rolldownOptions: {
      external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client', '@offtab/app-sdk'],
    },
  },
});
```

Then run `npx vite build`. It empties `ui/` first, so keep only built files there. This needs Vite 8
or newer; in older versions, `rolldownOptions` is called `rollupOptions`.

To build each time you save, run `npx vite build --watch`. Then
[restart your app](first-app.md#change-it) to see the edit.

Build for production, as above. Offtab doesn't share `react/jsx-dev-runtime`, which development
builds use.

## If you must bundle React

Export `mount` instead of a component, and render with your own copy:

```jsx
import { createRoot } from 'react-dom/client';

export const mount = (element) => {
  const root = createRoot(element);
  root.render(<Counter />);
  return () => root.unmount();
};
```

Don't also export a default, or Offtab uses that instead.
