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

JSX has to be built before it can run. Offtab does that for you.

## Start from the template

Open **Manage apps**, choose **Add app** and type a name. Offtab makes an app in TypeScript and React, with
a page and a backend, in your apps folder. It works as it is, with nothing to install. Turn it on to see it.

The app's `README.md` says what each file is for. Its `AGENTS.md` teaches AI tools, such as Claude Code
or Cursor, to write Offtab apps. The [Hello React example](../examples/hello-react) also has a Settings
page and notifications.

## How Offtab builds your app

Put your source in `src`. In `app.json`, name the files that Offtab makes from it:

| You write               | Offtab makes       |
| ----------------------- | ------------------ |
| `src/ui/index.tsx`      | `ui/index.js`      |
| `src/ui/settings.tsx`   | `ui/settings.js`   |
| `src/backend/index.ts`  | `backend/index.js` |
| CSS that a page imports | `ui/index.css`     |
| `public/`               | The same, in `ui/` |

`.ts`, `.jsx` and `.js` files work too. You don't need Node or any build tools.

Offtab builds your app when you turn it on and when you choose
[**Restart**](first-app.md#change-it). It also does when it opens, if you've edited the source since.

- **If there's a mistake,** Offtab shows the file and line. The app keeps running with its last working
  files. The app's log has every mistake.
- **Don't edit `ui` or `backend`.** Each build replaces the whole folder. Offtab won't replace one that
  has files it didn't build.
- **Import images and fonts** from your code or CSS, or put them in `public`.
- **[Tailwind](styling.md#use-tailwind)** works with nothing to install.
- **Types aren't checked.** Run `npm run typecheck` in an app from the template, or use your editor.

### Packages

Add the npm packages that your app uses to `dependencies` in its `package.json`. Offtab installs them when it
builds your app, so you and your users don't need npm. React and the [SDK](app-sdk.md) are already there.

Offtab puts the packages you import in the built files, except
[compiled ones](backends.md#compiled-packages) in a backend.

- **It uses your npm,** or its own pnpm if you have no npm. With a `pnpm-lock.yaml`, it always uses its own pnpm.
- **Share a lockfile,** so your users get the same versions as you. Offtab follows it, but never writes one. Its
  pnpm can't read a `package-lock.json`.
- **`devDependencies` aren't installed.** Run `npm install` if you want them, such as for your editor.
- **If you run `npm install` yourself,** Offtab leaves `node_modules` alone from then on. Delete the folder to go back.
- **You install packages yourself** for an app with a Yarn or Bun lockfile, or in a workspace.
- **New versions wait 3 days,** unless they're in your lockfile, because most malicious ones are found by then.
- **Packages must come from the npm registry,** not Git, a URL or a folder. Offtab doesn't read your `.npmrc`, so
  private registries don't work.

Packages can have install scripts, which run any code they like. Offtab only runs them for an app that may
[run a backend](permissions.md).

### What it won't do

- **Run your code while it builds.** Tailwind plugins and config files written in JavaScript don't work.
- **Use files outside your app's folder,** even through a link. The exception is packages in a
  `node_modules` folder above it, as in a monorepo.
- **Build Vue, Svelte or CSS modules.** For those, use your own build.

## Use your own build

Offtab leaves your app alone if its `package.json` has a `build` script. You then run the build yourself
after each edit, before you choose **Restart**. The rest of this page is about that.

### Leave React out of your bundle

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

### Build with Vite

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

Add `"build": "vite build"` to `scripts` in your `package.json`, then run `npm run build`. It empties
`ui/` first, so keep only built files there. This needs Vite 8 or newer; in older versions, `rolldownOptions` is called `rollupOptions`.

To build each time you save, run `npx vite build --watch`. Then
[restart your app](first-app.md#change-it) to see the edit.

Build for production, as above. Offtab doesn't share `react/jsx-dev-runtime`, which development
builds use.

### If you must bundle React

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
