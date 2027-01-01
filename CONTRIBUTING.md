# Contributing

Thanks for helping with Offtab. This page sets out how we write code, docs and commits. `CLAUDE.md`
holds the short version for AI coding tools. When a standard changes, update this page, `CLAUDE.md`
and `AGENTS.md` in the same pull request.

## Set up

You need Node 24 and pnpm 10. With [Corepack](https://nodejs.org/api/corepack.html), pnpm comes
with Node:

```sh
corepack enable
pnpm install
pnpm check
```

`pnpm install` also installs the Git hooks. See the [README](README.md) for every command.

## Before you open a pull request

Run `pnpm check`. It runs the same lint, format and type checks that must pass before a merge.

The Git hooks check your work as you commit:

- **pre-commit:** Prettier, ESLint and cspell on the files you staged.
- **commit-msg:** commitlint checks the message follows Conventional Commits.

## Readable and concise code

Code is read far more often than it's written. Write the version a newcomer understands on first
reading, then make it as short as it can be while staying clear.

- **Early returns, shallow nesting.** Use guard clauses instead of nested `if`s, at most 3 levels
  deep, and no `else` after a `return`.
- **Small functions and files.** A function does one thing, usually in under 40 lines. A file stays
  under about 300 lines.
- **Clear names.** Write `appLog`, not `al`. Booleans read as questions: `isEnabled`,
  `hasToken`. Use one-letter names only in tiny scopes.
- **No clever code.** No one-liners that need decoding. Name your numbers:
  `const MATCH_POLL_SECONDS = 120`.
- **Plain `if` statements for decisions.** Use a ternary only to pick between two simple values. Don't
  nest ternaries, put `&&` or `||` in one, or mix `&&` with `||`. Write a small function with early
  returns instead:

  ```ts
  // Hard to follow
  const isAgreed = approval ? isSame(approval, asked) : saved && isCovered(saved, asked);

  // Clear
  const hasAgreed = (): boolean => {
    if (approval) return isSame(approval, asked);
    if (saved) return isCovered(saved, asked);
    return false;
  };
  ```

- **No speculative code.** Build what the ticket needs. Delete dead code; Git remembers it.
- **Abstract on the third use.** Copying once is fine. Extract a helper when a third copy appears.
- **Pure core, effects at the edges.** Keep decisions in pure functions. Thin outer layers do the
  file, network and IPC work.
- **Immutable by default.** Use `const` and `readonly`, and never change a function's arguments.
- **`async` and `await` only.** No `.then()` chains.

ESLint checks what it can measure. Errors block a merge: nesting, nested ternaries, `&&` or `||` in a
ternary, `&&` mixed with `||`, `else` after `return`, `prefer-const` and `.then()`. Warnings don't
block, but don't add new ones without a reason: function and file length, complexity, magic numbers
and short names.

## TypeScript

- Strict mode, plus `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`.
- No `any`. Use `unknown` and narrow it.
- **Single quotes** for strings. Use double quotes only when the text contains an apostrophe
  (`"Offtab's"`), and backticks only for `${}` or several lines. JSX attributes use double quotes,
  like HTML. Prettier enforces this (`singleQuote`).
- Write functions as arrow functions, including components: `export const Sidebar = () => ...`.
  Class methods are the only exception. Arrow functions aren't hoisted, so define helpers before
  code that calls them as the module loads.
- Use `import type` for types.
- Name files in kebab-case, for example `app-log.ts`. Put tests next to the code:
  `app-log.test.ts`.
- Use named exports. Don't add barrel files (an `index.ts` that re-exports a folder).

## React

- Function components only, with logic in small custom hooks.
- Keep state local with `useState`. Shared UI state, such as the theme, sidebar and palette, lives
  in [Zustand](https://zustand.docs.pmnd.rs/) stores (`*-store.ts`). Components read only the
  parts they need: `useSidebarStore((state) => state.isCollapsed)`.
- Build the UI from the components in `@offtab/app-sdk`, which apps use too. Ones that only Offtab
  needs are in `components/ui`. Style with Tailwind and the theme tokens. Don't hard-code colours.
- Every control has a label and works from the keyboard. ESLint runs `jsx-a11y`.

## IPC

The renderer talks to the main process through one typed contract in
`apps/desktop/src/shared/ipc-contract.ts`. Every channel has a zod schema for its request and
response, and the main process checks both. Add a channel to the contract first, then its handler.

## Errors and logging

- Throw `OfftabError` with a stable `code`, such as `MANIFEST_INVALID`, and the original error as
  `cause`.
- Don't swallow errors. Handle them, or let them reach a boundary that logs them.
- Messages for users say what happened and what to do next. Codes and stack traces go in the log.
- Log with `createLogger('scope')`. The logger writes JSON lines to `~/.offtab/logs/` and redacts
  secret fields.
- Don't use `console.log`.
- Never log secrets, tokens or request bodies.

## Writing: docs, comments and UI text

- **Short sentences**, about 20 words or fewer, with the point first.
- **Plain words:** "use", not "utilise"; "start", not "initiate".
- **Active voice**, and speak to the reader as "you".
- **No filler or hype.** Cut words like `simply`, `just`, `very` and `in order to`, and marketing
  words like `powerful` or `seamless`.
- **British English:** colour, organise, behaviour, licence (noun). Code keeps its own spelling.
- **Sentence case** for headings, buttons and menus.
- **Few words in the UI.** One short sentence per description, or none if the screen is clear without
  it. Don't explain what the user can already see, or list every case. Always keep a short warning
  when something can run code or delete data.
- **Straight apostrophes and quotes:** `'` or `\'`, never the curly `’`, in code, tests, docs and UI
  text.
- Buttons are verbs: "Run now", not "OK".
- Comments are rare. Write one only for what the code can't say: a non-obvious reason, a
  workaround or a platform quirk.

The docs for people who make apps are in `docs`. Update them in the same change as the code. The
tables in `docs/app-json.md` come from the manifest schema: run `pnpm docs:reference` after you
change it.

Vale checks the Markdown and cspell checks spelling. Both report warnings in CI without blocking.

## Tests

Tests are light. Write them where they're clearly needed. That means logic that's easy to get
wrong, such as signing, permissions and restarts, and bug fixes that could come back. `pnpm test` runs the unit
tests and `pnpm test:e2e` runs the end-to-end tests. Tests run in CI but don't block a merge. Fix
or remove a failing test; don't leave it failing.

No code inside strings. Put test apps and scripts in real files, such as in
`apps/desktop/e2e/apps`, so they're highlighted, formatted and checked.

## Make an app from the source

**Add app** in Offtab makes an app from `templates/starter`. This does the same from a terminal, and also
installs the packages that check the app's types:

```sh
pnpm new-app rain-check
```

It puts the app in your apps folder. To put it somewhere else, add `--to` and a folder.

## Make an installer

`pnpm package` makes the installers for the system you're on, in `apps/desktop/dist`. On Linux, the
`.rpm` needs `rpmbuild`, which is in the `rpm` package on Ubuntu. To make only one, add the system and its name:

```sh
pnpm package --linux AppImage
```

To run an end-to-end test on the packaged app, set `OFFTAB_PROGRAM` to its program's full path. Only
**Add app**'s tests are meant for this:

```sh
cd apps/desktop
OFFTAB_PROGRAM="$PWD/dist/linux-unpacked/offtab" pnpm exec playwright test add-app
```

- The settings are in `apps/desktop/electron-builder.yml`.
- The app icon is `build/icon.svg`, and `build/icon-mac.svg` with macOS's margin. After a change, export
  the PNG files again. `resources/icon.png` is the 512-pixel one.
- esbuild is a program for one system and processor, so `build/add-esbuild.ts` puts the right one in each
  installer. The macOS ones are for two processors: run `pnpm install --cpu=x64 --cpu=arm64` first.
- Packages from npm are bundled into the app, with their licences. Add the licence of a new font to
  `extraResources`.
- pnpm goes in the installers as it is, to install apps' npm packages. Keep it on version 10: version 12 is
  a separate program for each system.
- Never use `--no-sandbox`. See [Install Offtab](docs/install.md#if-the-appimage-doesnt-start).

## Work on the site

`pnpm dev:site` starts the site at `http://localhost:3000`. To see what gets published, run
`pnpm --filter @offtab/site build`, which puts plain files in `apps/site/out`.

- The build asks GitHub for the latest release, for the download links. It fails if an installer is missing.
- It's styled with Tailwind and the app's theme, so a change to `tokens.css` changes the site too.
- Use the components in `packages/app-sdk` first. Import each one from its own file, such as
  `@offtab/app-sdk/components/card.tsx`, as Next.js can't load the others on the server. For anything else,
  copy the shadcn/ui one into `src/components/ui`.
- `.github/workflows/site.yml` checks it and publishes it to GitHub Pages after each change on `main`, and when you
  publish a release. The app's CI doesn't run on `main` when only the site changes.

## Make a release

A version tag makes a draft release on GitHub, with the installers for every system. It also sends the
two npm packages, `offtab` and `@offtab/app-sdk`, to wait for approval. Nobody else can install any of it
until you publish it.

1. **Rehearse.** On GitHub, open **Actions**, choose **Release**, then **Run workflow** on `main`. It runs
   every test, makes the installers and tries each packaged app. It then updates an older Offtab to the
   new one, except on macOS, where it looks for **Download update**. It keeps nothing.
2. **Set the version** in the `package.json` of `apps/desktop`, `packages/app-sdk` and
   `packages/client-node`. They always have the same one, as a new app asks for the packages that match its
   Offtab.
3. **Commit and push** to `main`, such as with the message `chore: release 0.1.0`.
4. **Tag it.** The tag must be `v` and the version:

   ```sh
   git tag v0.1.0
   git push origin v0.1.0
   ```

5. **Check the draft** in **Releases**. Install it on at least one system, then write what's new.
6. **Approve both packages** on npmjs.com, with two-factor authentication. Do this before the next step,
   as new apps ask for them.
7. **Publish the draft.**

A failed test stops a release. If something is wrong before you approve the packages, reject them on
npmjs.com, and delete the draft and the tag. Fix it, then start again from step 3:

```sh
git push --delete origin v0.1.0
git tag --delete v0.1.0
```

Never reuse the tag of a published release, or a version that's on npm. Make a new version instead.

The workflow is `.github/workflows/release.yml`. npm trusts it by that name, so don't rename it. A new
kind of installer must be added to its list of files.

## Dependencies

Prefer what Node, Electron and the browser already provide. A new runtime dependency needs a
one-line reason in its pull request. Licences must be MIT-compatible: MIT, ISC, BSD or Apache-2.0.

## Commits and pull requests

- Work on a short-lived branch named `{type}/{short-description}`, for example
  `feat/command-palette`.
- Use [Conventional Commits](https://www.conventionalcommits.org/) for commits and pull request
  titles: `feat(desktop): add the command palette`.
  - Types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `ci`, `build` and `perf`.
  - Scopes are optional: `desktop`, `sdk`, `client-node`, `client-py`, `manifest`, `examples`,
    `site` and `docs`.
  - Mark breaking changes with `!`.
- Keep a pull request to one concern and under about 400 changed lines. Put refactors in their own
  pull request.
- Link the ticket ID, such as `01-04`, in the description.
- Pull requests are squash-merged, so the title becomes the commit on `main`.

## Merging

To merge into `main`, a pull request must pass lint, format and typecheck, and be up to date with
`main`.

Offtab needs no review while it has one maintainer. When a second maintainer joins, turn on "one
approving review" in the branch rules and add a `CODEOWNERS` file. Update this page, `CLAUDE.md`
and `AGENTS.md` in the same pull request.
