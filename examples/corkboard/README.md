# Corkboard

Paper notes you can write on and move around. It shows how a React app can have its own look with
Tailwind, and how to keep a menu's styles in an isolated app.

## Try it

In Offtab, open **Manage apps** and choose **Add app**, then **Try an example**. Add **Corkboard** and turn it
on. Offtab installs the package for its menus, so the first time needs the internet.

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

See [Give your app its own look](https://github.com/offtab-dev/offtab/blob/main/docs/styling.md#give-your-app-its-own-look).

## Change it

Edit the files in your apps folder, then
[restart the app](https://github.com/offtab-dev/offtab/blob/main/docs/first-app.md#change-it). Offtab builds it and shows the change.

To run the tests, use `npm install` and then `npm test`, in the app's folder.

To work on the copy in [Offtab's repo](https://github.com/offtab-dev/offtab) instead, run `pnpm install`
there. Then put a symlink to this folder in your apps folder.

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
