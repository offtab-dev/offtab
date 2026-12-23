# Offtab

Offtab runs your own web apps in one desktop window. Apps can have a backend, run jobs on a
schedule and send notifications. It works on Linux, macOS and Windows.

Offtab is in early development and doesn't run yet.

## Develop

You need Node 24 and pnpm 10. With [Corepack](https://nodejs.org/api/corepack.html), pnpm comes
from the version pinned in `package.json`.

```sh
corepack enable
pnpm install
pnpm check
```

| Command             | What it does                            |
| ------------------- | --------------------------------------- |
| `pnpm dev`          | Start the desktop app with hot reload   |
| `pnpm build`        | Build every package                     |
| `pnpm lint`         | Lint every package with ESLint          |
| `pnpm format`       | Format every file with Prettier         |
| `pnpm format:check` | Check formatting without changing files |
| `pnpm typecheck`    | Type-check every package                |
| `pnpm test`         | Run unit tests                          |
| `pnpm check`        | Lint, check formatting and type-check   |

## Layout

```
apps/       the desktop app
packages/   the app SDK, backend clients and manifest schema
examples/   example apps
```

## Licence

[MIT](LICENSE)
