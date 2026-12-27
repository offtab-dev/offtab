# Hello Python

A page with a Python backend, and nothing to build or install. A button counts, and the backend keeps
the count, so it's still there after a restart. The backend also shows the count in the sidebar and
in a notification.

## Try it

You need Python 3.10 or newer. Copy this folder into your apps folder, or put a symlink to it there. Then turn on **Hello Python**
in **Manage apps**.

## Change it

After you edit `server.py`, choose **Hello Python** in **Manage apps** and restart its backend. For the files
in `ui/`, turn on [dev mode](../../docs/first-app.md#change-it) there to see your edits as you save.

## What's here

- `app.json`: the app's name, page and backend.
- `server.py`: the backend. It only answers requests from Offtab.
- `ui/index.js`: the page. It asks the backend for the count.
- `ui/index.css`: the styles, which use Offtab's colours.

See [Add a backend](../../docs/backends.md).
