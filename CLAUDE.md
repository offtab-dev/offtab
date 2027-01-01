# Offtab

Electron desktop app that runs developers' own web apps in one window, with backends and
notifications. `CONTRIBUTING.md` has the full standards; this is the short version.

## Commands

- `pnpm dev`: run the desktop app with hot reload
- `pnpm check`: lint, format check and typecheck. Run it before you finish.
- `pnpm test`: unit tests (Vitest)
- `pnpm test:e2e`: build, then end-to-end tests (Playwright)
- `pnpm lint:fix`, `pnpm format`: fix lint and formatting

## Layout

- `apps/desktop/src/main`: Electron main process
- `apps/desktop/src/preload`: the bridge; exposes only `window.offtab.invoke`
- `apps/desktop/src/renderer/src`: React UI
- `apps/desktop/src/shared`: code both sides use, including the IPC contract
- `apps/desktop/e2e`: Playwright tests
- `apps/site`: the site at offtab.dev, made with Next.js. `src/app` needs default exports
- `docs`: docs for people who make apps

## Rules that are easy to miss

- No `any`. Use `unknown` and narrow it.
- Single quotes. Double quotes only when the text contains an apostrophe (`"Offtab's"`), and in JSX
  attributes. Prettier enforces it.
- Arrow functions only (`const name = () => {}`); class methods are the exception.
- Every IPC channel is in `src/shared/ipc-contract.ts` with zod schemas. Add it there first.
- Throw `OfftabError` with a stable `code`. Log with `createLogger(scope)`, never `console.log`.
  Never log secrets, tokens or request bodies.
- Shared UI state lives in Zustand stores (`*-store.ts`); local state uses `useState`.
- Files in kebab-case. Named exports. No barrel files.
- Comments only for what the code can't say.
- No code inside strings. Test apps and scripts are real files, such as in `apps/desktop/e2e/apps`.
- Update `docs` when you change something for people who make apps. After a change to the manifest
  schema, run `pnpm docs:reference`.
- Conventional Commits: `feat(desktop): add the command palette`.

## Readability checklist

- Early returns; nesting at most 3 deep; no `else` after `return`.
- Small functions (under about 40 lines) and files (under about 300).
- Clear names; booleans read as questions (`isEnabled`).
- No clever code and no magic numbers.
- Plain `if` statements for decisions. A ternary only picks between two simple values: no nesting, and
  no `&&` or `||` in it. Don't mix `&&` with `||`.
- No speculative code: build only what the ticket needs.
- Pure functions for decisions; file, network and IPC work at the edges.

## Writing

Docs, comments, UI text and commit messages:

- Short sentences, plain words, active voice.
- No filler or hype words.
- British spelling (colour, organise, behaviour, licence as a noun).
- Sentence case for headings, buttons and menus.
- Keep UI text to a few words: one short sentence per description, or none if the screen is clear
  without it. Don't explain what the user can already see.
- Straight apostrophes and quotes (`'` or `\'`), never curly ones (`’`), in code, tests and UI text.
