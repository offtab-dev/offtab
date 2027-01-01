# Offtab

[![CI](https://github.com/offtab-dev/offtab/actions/workflows/ci.yml/badge.svg)](https://github.com/offtab-dev/offtab/actions/workflows/ci.yml)

Offtab runs your own web apps in one desktop window. Apps can send notifications, and have a backend
that keeps working while their page is closed. It works on Linux, macOS and Windows.

Offtab is in early development. [Install it](docs/install.md), or run it from [the source](#develop).

Once it's installed, you don't need Node, npm or pnpm to use Offtab or make an app.

## Make an app

- [Make your first app](docs/first-app.md)
- [`app.json` reference](docs/app-json.md)
- [Use React](docs/react.md)
- [App SDK reference](docs/app-sdk.md)
- [Style your app](docs/styling.md)
- [Add a backend](docs/backends.md)
- [Backend SDK reference](docs/backend-sdk.md)
- [Permissions](docs/permissions.md)

## Develop

To work on Offtab itself, you need Node 24 and pnpm 10. With [Corepack](https://nodejs.org/api/corepack.html), pnpm comes
from the version pinned in `package.json`.

```sh
corepack enable
pnpm install
pnpm dev
```

| Command             | What it does                                                                         |
| ------------------- | ------------------------------------------------------------------------------------ |
| `pnpm dev`          | Start the desktop app with hot reload                                                |
| `pnpm dev:site`     | Start the site with hot reload                                                       |
| `pnpm new-app`      | Make an app from the [starter template](CONTRIBUTING.md#make-an-app-from-the-source) |
| `pnpm build`        | Build every package                                                                  |
| `pnpm package`      | Make installers for the system you're on                                             |
| `pnpm lint`         | Lint every package with ESLint                                                       |
| `pnpm format`       | Format every file with Prettier                                                      |
| `pnpm format:check` | Check formatting without changing files                                              |
| `pnpm typecheck`    | Type-check every package                                                             |
| `pnpm test`         | Run unit tests                                                                       |
| `pnpm test:e2e`     | Build the app and run end-to-end tests with Playwright                               |
| `pnpm check`        | Lint, check formatting and type-check                                                |
| `pnpm spell`        | Check spelling with cspell                                                           |
| `pnpm licences`     | Check production dependencies have allowed licences                                  |

## Layout

```
apps/       the desktop app, and the site at offtab.dev
packages/   the app SDK, backend clients and manifest schema
docs/       docs for people who make apps
examples/   example apps
templates/  what new apps start from
```

## Licence

[MIT](LICENSE)

## Known issues

### Tray icon on Linux

Closing Offtab's window keeps it running in the tray. Most Linux desktops show tray icons, but
GNOME needs the
[AppIndicator and KStatusNotifierItem Support](https://extensions.gnome.org/extension/615/appindicator-support/)
extension. Without it, Offtab shows a one-time message when you first close the window. Launch
Offtab again to reopen it, or press Ctrl+Q in its window to quit.
