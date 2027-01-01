# Hello Node

A page with a Node backend, and nothing to build or install. A button counts, and the backend keeps
the count, so it's still there after a restart. The backend also sends the count in a
notification. The number in the sidebar is how many of them are unread.

## Try it

Copy this folder into your apps folder, or put a symlink to it there. Then turn on **Hello Node**
in **Manage apps**.

## Change it

Edit `server.js` or the files in `ui/`, then [restart the app](../../docs/first-app.md#change-it).

## What's here

- `app.json`: the app's name, page and backend.
- `server.js`: the backend. It only answers requests from Offtab.
- `ui/index.js`: the page. It asks the backend for the count.
- `ui/index.css`: the styles, which use Offtab's colours.

See [Add a backend](../../docs/backends.md).
