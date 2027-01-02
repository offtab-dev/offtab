# Focus Timer

Times your work and your breaks: 25 minutes of focus, then a 5-minute break, with a longer one after
every fourth session. It shows how an app can have its own look, and how a timer can keep going while
its page is closed.

## Try it

In Offtab, open **Manage apps** and choose **Add app**, then **Try an example**. Add **Focus Timer** and turn it
on.

Start a session and close the window. You still get a notification at the end, as long as Offtab is
running. The sidebar shows the minutes left.

## Its own look

`"isolation": "shadow"` in `app.json` keeps the app's CSS and Offtab's apart. So `ui/index.css` can
have plain rules, such as one for `button`, and the page stays cream when Offtab is dark.

`@font-face` does nothing in an isolated app, so `ui/font.js` loads the font with `loadFonts()`. The
font files are in the app, because Offtab blocks fonts from other sites.

See [Give your app its own look](https://github.com/offtab-dev/offtab/blob/main/docs/styling.md#give-your-app-its-own-look).

## The timer

The page only shows the time. The backend keeps it:

- It saves when the session ends, not how long is left. After a restart, it works out the rest.
- It sets a timer for the end, and sends the notification then.
- It looks at the clock every minute, because timers can stop while the computer sleeps.

If Offtab isn't running when a session ends, you get the notification when it next starts.

## Change it

Edit the files in your apps folder, then
[restart the app](https://github.com/offtab-dev/offtab/blob/main/docs/first-app.md#change-it). The pages are in `ui/`, and the backend is
`server.js` and `lib/`. There's nothing to build.

To run the tests, use `npm install` and then `npm test`, in the app's folder.

To work on the copy in [Offtab's repo](https://github.com/offtab-dev/offtab) instead, run `pnpm install`
there. Then put a symlink to this folder in your apps folder.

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
