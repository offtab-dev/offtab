# Contributing

Thanks for helping with Offtab. This page is short for now. It will grow as the project's tooling
is set up.

## Set up

1. Install Node 24 and enable Corepack: `corepack enable`.
2. Install dependencies: `pnpm install`.
3. Before opening a pull request, run `pnpm check`.

## Code

- TypeScript is strict. Don't use `any`; use `unknown` and narrow it.
- Name files in kebab-case, for example `job-runner.ts`. Use named exports.
- Write functions as arrow functions, including components: `export const Sidebar = () => ...`.
  Class methods are the only exception.
- Keep functions small, return early, and avoid clever code.
- Write only what the change needs. Delete dead code instead of commenting it out.
- Keep comments rare. Use them to explain why, not what.

## Writing

Write docs, comments and UI text in British English. Use short sentences, plain words and the
active voice. Leave out filler such as "simply" or "just".

## Commits and pull requests

- Use [Conventional Commits](https://www.conventionalcommits.org/), for example
  `feat(scheduler): pause a job after 5 failures`.
- Keep each pull request to one change, ideally under 400 lines.
- Pull requests are squash-merged.
