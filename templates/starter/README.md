# Starter

An app for [Offtab](https://offtab.org), made with TypeScript and React.

## Change it

- `app.json`: the app's name, colour, pages and permissions.
- `src/ui/index.tsx`: the page.
- `src/ui/index.css`: Tailwind with Offtab's theme.
- `src/backend/index.ts`: the backend, which runs even when the page is closed.

After an edit, build it, then choose **Restart** in Offtab's title bar:

```sh
npm run build
```

Don't edit `ui/` or `backend/`. Each build replaces them.

`npm run typecheck` checks the types, which building doesn't.

To have an AI tool change it, open this folder in one, such as Claude Code or Cursor. `AGENTS.md`
teaches it how to write Offtab apps.

## If you don't need a backend

1. Delete `src/backend`, `backend` and `vite.backend.config.ts`.
2. In `package.json`, change `build` to `vite build`.
3. In `app.json`, delete `backend` and `permissions`.
4. In `src/ui/index.tsx`, delete the button and `sayHello`.

## Learn more

- [App SDK reference](https://github.com/offtab-dev/offtab/blob/main/docs/app-sdk.md)
- [Add a backend](https://github.com/offtab-dev/offtab/blob/main/docs/backends.md)
- [Permissions](https://github.com/offtab-dev/offtab/blob/main/docs/permissions.md)
