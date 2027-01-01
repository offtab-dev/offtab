# Hello Python

A page with a Python backend, and nothing to build or install. A button counts, and the backend keeps
the count, so it's still there after a restart. The backend also sends the count in a
notification. The number in the sidebar is how many of them are unread.

## Try it

You need Python 3.10 or newer. Copy this folder into your apps folder, or put a symlink to it there. Then turn on **Hello Python**
in **Manage apps**.

## Change it

Edit `server.py` or the files in `ui/`, then [restart the app](../../docs/first-app.md#change-it).

## What's here

- `app.json`: the app's name, page and backend.
- `server.py`: the backend. It only answers requests from Offtab.
- `ui/index.js`: the page. It asks the backend for the count.
- `ui/index.css`: the styles, which use Offtab's colours.

See [Add a backend](../../docs/backends.md).
