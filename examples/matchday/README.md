# Matchday

Premier League scores, fixtures and match alerts for the team you follow. It uses most of Offtab: a
React page, a Node backend with a timer, notifications, a sidebar badge and a Settings page.

## Try it

From the root of this repo:

```sh
pnpm install
pnpm --filter matchday build
```

Copy this folder into your apps folder, or put a symlink to it there. Then turn on **Matchday** in
**Manage apps**. It follows Everton until you choose another team in its Settings.

There may be no match on today. To see one, open **Settings** at the top of Matchday's page, and
choose **Demo match** as the source. It replays Everton 2-2 Liverpool from 12 February 2025 in about
10 minutes. It kicks off after a minute, and you get each alert as it happens. To start again, choose
the other source and then the demo.

## Where the scores come from

Matchday reads Fantasy Premier League's website, with no account or key. **This isn't an official
API.** It can change or stop at any time, and its terms for other apps aren't clear. Matchday asks it
as little as it can: once a minute during matches, and otherwise no more than every 10 minutes. Goals can
show up a few minutes late.

If it stops working, Matchday says why. The files to fix are `lib/fpl-source.js` and
`lib/read-fpl.js`.

## Change it

After an edit, [restart the app](../../docs/first-app.md#change-it) to see it. This needs the symlink,
because a copy doesn't change.

- **The pages:** run `pnpm --filter matchday watch`, which builds them each time you save.
- **The backend:** there's nothing to build.
- **Tests:** run `pnpm --filter matchday test`.

## What's here

- `app.json`: the app's name, pages, backend and permissions, and its settings with their defaults.
- `server.js`: the backend. It only answers requests from Offtab.
- `lib/api.js`: what the pages can ask the backend for.
- `lib/source.js`: the two places matches come from, and the shapes they share.
- `lib/match-check.js`: checks the team's matches, sends the alerts and sets the badge.
- `lib/find-alerts.js`: decides which alerts to send.
- `lib/check-forever.js`: the timer.
- `src/ui/index.tsx`: the page with the scores.
- `src/ui/settings.tsx`: the Settings page.
- `vite.config.ts`: builds the pages into `ui/`.

See [Add a backend](../../docs/backends.md), [Use React](../../docs/react.md) and the
[App SDK reference](../../docs/app-sdk.md).
