# Focus Timer

Times your work and your breaks: 25 minutes of focus, then a 5-minute break, with a longer one after
every fourth session. It shows how an app can have its own look, and how a timer can keep going while
its page is closed.

## Try it

Copy this folder into your apps folder, or put a symlink to it there. Then turn on **Focus Timer** in
**Manage apps**. There's nothing to build.

Start a session and close the window. You still get a notification at the end, as long as Offtab is
running. The sidebar shows the minutes left.

## Its own look

`"isolation": "shadow"` in `app.json` keeps the app's CSS and Offtab's apart. So `ui/index.css` can
have plain rules, such as one for `button`, and the page stays cream when Offtab is dark.

`@font-face` does nothing in an isolated app, so `ui/font.js` loads the font with `loadFonts()`. The
font files are in the app, because Offtab blocks fonts from other sites.

See [Give your app its own look](../../docs/styling.md#give-your-app-its-own-look).

## The timer

The page only shows the time. The backend keeps it:

- It saves when the session ends, not how long is left. After a restart, it works out the rest.
- It sets a timer for the end, and sends the notification then.
- It looks at the clock every minute, because timers can stop while the computer sleeps.

If Offtab isn't running when a session ends, you get the notification when it next starts.

## Change it

- **The pages:** edit the files in `ui/`. Turn on [dev mode](../../docs/first-app.md#change-it) to see
  your edits as you save.
- **The backend:** after an edit, choose **Focus Timer** in **Manage apps** and restart it.
- **Tests:** run `pnpm install`, then `pnpm --filter focus-timer test`, from the root of this repo.

## What's here

- `app.json`: the app's name, pages, backend and permissions, and its settings with their defaults.
- `server.js`: the backend. It only answers requests from Offtab.
- `lib/timer.js`: the rules, such as which session comes next.
- `lib/timer-service.js`: saves the timer, sends the notifications and sets the badge.
- `ui/index.js`: the page with the timer. `ui/timer-view.js` and `ui/dial.js` draw it, and
  `ui/clock.js` counts down.
- `ui/settings.js`: the Settings page.
- `ui/index.css`: the styles for both.
- `ui/fonts/`: [Metropolis](https://fontsource.org/fonts/metropolis), which is in the public domain. You
  can use it anywhere.
