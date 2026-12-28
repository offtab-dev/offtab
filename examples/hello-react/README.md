# Hello React

A page made with React, Offtab's components and Tailwind. One button counts, and shows the
count beside the app in the sidebar. The other sends a notification. A Settings page changes both.

## Try it

From the root of this repo:

```sh
pnpm install
pnpm --filter hello-react build
```

Copy this folder into your apps folder, or put a symlink to it there. Then turn on **Hello React** in
**Manage apps**.

## Change it

Run `pnpm --filter hello-react watch`, which builds each time you save. Then
[restart the app](../../docs/first-app.md#change-it) to see the edit. This needs the symlink,
because a copy doesn't change.

## What's here

- `app.json`: the app's name and pages, and its settings with their defaults.
- `src/ui/index.tsx`: the page.
- `src/ui/settings.tsx`: the Settings page, made with Offtab's settings components.
- `src/ui/use-settings.ts`: loads and saves the settings.
- `src/ui/styles.tsx`: adds the stylesheet to a page.
- `src/ui/index.css`: Tailwind with Offtab's theme.
- `vite.config.ts`: builds the pages into `ui/`.

See [Use React](../../docs/react.md) and [Style your app](../../docs/styling.md).
