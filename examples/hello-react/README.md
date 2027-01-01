# Hello React

A page made with React, Offtab's components and Tailwind. One button counts. The other
sends a notification, and the sidebar shows how many are unread. A Settings page changes what the
notification says.

## Try it

From the root of this repo:

```sh
pnpm install
```

Copy this folder into your apps folder, or put a symlink to it there. Then turn on **Hello React** in
**Manage apps**.

## Change it

After an edit, [restart the app](../../docs/first-app.md#change-it). Offtab builds it and shows the change.
This needs the symlink, because a copy doesn't change.

## What's here

- `app.json`: the app's name and pages, and its settings with their defaults.
- `src/ui/index.tsx`: the page.
- `src/ui/settings.tsx`: the Settings page, made with Offtab's settings components.
- `src/ui/use-settings.ts`: loads and saves the settings.
- `src/ui/styles.tsx`: adds the stylesheet to a page.
- `src/ui/index.css`: Tailwind with Offtab's theme.

See [Use React](../../docs/react.md) and [Style your app](../../docs/styling.md).
