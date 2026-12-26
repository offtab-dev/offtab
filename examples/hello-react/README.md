# Hello React

A page made with React, Offtab's components and Tailwind. One button counts, and shows the
count beside the app in the sidebar. The other sends a notification.

## Try it

From the root of this repo:

```sh
pnpm install
pnpm --filter hello-react build
```

Copy this folder into your apps folder, or put a symlink to it there. Then turn on **Hello React** in
**Manage apps**.

## Change it

Run `pnpm --filter hello-react watch`, and turn on
[dev mode](../../docs/first-app.md#change-it). This needs the symlink, because a copy doesn't change.

## What's here

- `app.json`: the app's name and page.
- `src/ui/index.tsx`: the page.
- `src/ui/index.css`: Tailwind with Offtab's theme.
- `vite.config.ts`: builds the page into `ui/`.

See [Use React](../../docs/react.md) and [Style your app](../../docs/styling.md).
