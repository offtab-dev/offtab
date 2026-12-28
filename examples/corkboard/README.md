# Corkboard

Paper notes you can write on and move around. It shows how a React app can have its own look with
Tailwind, and how to keep a menu's styles in an isolated app.

## Try it

From the root of this repo:

```sh
pnpm install
pnpm --filter corkboard build
```

Copy this folder into your apps folder, or put a symlink to it there. Then turn on **Corkboard** in
**Manage apps**.

- **With the mouse:** drag a note to move it, or click it to edit the text.
- **From the keyboard:** use Tab to go between notes, Enter to edit, Escape to finish and the arrow
  keys to move a note.
- **⋯** on a note changes its colour or deletes it. Deleting can't be undone.

## Its own look

`"isolation": "shadow"` in `app.json` keeps the app's CSS and Offtab's apart.

- **Tailwind:** `src/ui/index.css` imports Tailwind itself and adds the app's own colours and font. It
  doesn't use Offtab's theme.
- **Menus:** libraries often put these in the page's body, where the app's styles don't reach.
  `src/ui/note-menu.tsx` puts the menu in `usePortalContainer()` instead.
- **Font:** `src/ui/font.ts` loads it with `loadFonts()`, because `@font-face` does nothing here.

See [Give your app its own look](../../docs/styling.md#give-your-app-its-own-look).

## Change it

Run `pnpm --filter corkboard watch`, which builds each time you save. Then
[restart the app](../../docs/first-app.md#change-it) to see the edit. This needs the symlink,
because a copy doesn't change.

To run the tests, use `pnpm --filter corkboard test`.

## What's here

- `app.json`: the app's name, pages and permissions, and its settings with their defaults.
- `src/ui/index.tsx` and `src/ui/board.tsx`: the page with the board.
- `src/ui/paper-note.tsx`, `src/ui/note-text.tsx` and `src/ui/note-menu.tsx`: one note.
- `src/ui/use-move.ts`: moves a note with the mouse or the arrow keys.
- `src/ui/notes.ts`: creates and changes notes.
- `src/ui/use-notes.ts`: saves the notes with Offtab after each change.
- `src/ui/settings.tsx`: the Settings page.
- `public/fonts/`: [Crayon Libre](https://opengameart.org/node/190289) by GGBotNet, which is in the
  public domain (CC0). It only has the letters of European languages that use the Latin alphabet.
- `vite.config.ts`: builds the pages into `ui/`.
