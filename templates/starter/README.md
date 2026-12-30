# Starter

An app for [Offtab](https://offtab.org), made with TypeScript and React.

## Change it

- `app.json`: the app's name, colour, pages and permissions.
- `src/ui/index.tsx`: the page.
- `src/ui/index.css`: Tailwind with Offtab's theme.
- `src/backend/index.ts`: the backend, which runs even when the page is closed.

After an edit, choose **Restart** in Offtab's title bar. Offtab builds the app and shows the change. If
there's a mistake, it shows the file and line.

Don't edit `ui/` or `backend/`. Each build replaces them.

Offtab doesn't check types. To check them, run `npm install` once, then `npm run typecheck`. Your editor
uses the same packages.

To have an AI tool change it, open this folder in one, such as Claude Code or Cursor. `AGENTS.md`
teaches it how to write Offtab apps.

## If you don't need a backend

1. Delete `src/backend` and `backend`.
2. In `app.json`, delete `backend` and `permissions`.
3. In `src/ui/index.tsx`, delete the button and `sayHello`.

## Learn more

- [App SDK reference](https://github.com/offtab-dev/offtab/blob/main/docs/app-sdk.md)
- [Add a backend](https://github.com/offtab-dev/offtab/blob/main/docs/backends.md)
- [Permissions](https://github.com/offtab-dev/offtab/blob/main/docs/permissions.md)
