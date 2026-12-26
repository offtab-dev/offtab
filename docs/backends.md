# Add a backend

A backend is a program that runs while your app is on, even when its page is closed. Write it in
JavaScript, TypeScript or Python, or use any program that runs on the computer.

Pages can't send requests to a backend yet.

## Say what to run

Add `backend` to `app.json`:

```json
{
  "backend": { "entryPoint": "server.js" },
  "permissions": { "backend": true }
}
```

Offtab works out how to run the file from its name:

| File                                         | How it runs                                                |
| -------------------------------------------- | ---------------------------------------------------------- |
| `.js`, `.mjs`, `.cjs`, `.ts`, `.mts`, `.cts` | With Offtab's own Node, so nothing needs installing        |
| `.py`                                        | With [Python](#python)                                     |
| Anything else                                | As a program. On Linux and macOS, make it executable first |

Set `type` to `"node"`, `"python"` or `"exec"` to choose for yourself. The
[`app.json` reference](app-json.md#backend) lists the other fields.

Node removes TypeScript's types without checking them. Features that need compiling, such as `enum`,
don't work.

## Write the server

Listen on `127.0.0.1` and the port in `PORT`. Answer `/health` with a 2xx status when you're ready:

```js
import { createServer } from 'node:http';

const server = createServer((request, response) => {
  response.end(request.url === '/health' ? 'ok' : 'Hello');
});
server.listen(Number(process.env.PORT), '127.0.0.1');
```

Offtab starts it in your app's folder with these environment variables:

| Variable          | What it is                                                        |
| ----------------- | ----------------------------------------------------------------- |
| `PORT`            | The port to listen on. It can change each time                    |
| `OFFTAB_APP_NAME` | Your app's `name`                                                 |
| `OFFTAB_DATA_DIR` | A folder for your app's data. It's kept when your app is updated  |
| `OFFTAB_SECRET`   | For checking that requests come from Offtab. It changes each time |

## When it starts and stops

- It starts when your app is turned on, and each time Offtab starts.
- It starts again when `version`, or anything in `backend`, changes. After other edits, turn your
  app off and on.
- It has 30 seconds to answer the health check.
- If it stops or fails, Offtab starts it again after 1 second, then 2, then 4, up to 5 minutes.
- It stops when your app is turned off or Offtab quits. On Linux and macOS it gets `SIGTERM`, then 5
  seconds to finish. On Windows it's stopped at once.
- If you add a backend to an app that's already on, turn the app off and on to review it.

## Python

Python 3.10 or newer must be installed. Offtab uses the first of these that fits:

1. If your app has a `requirements.txt`, Offtab installs those packages for your app only. It
   installs them again when the file or the Python version changes.
2. If your app has a `.venv` that works, Offtab uses that.
3. Otherwise, it uses the computer's Python.

If `requirements.txt` points to other files, folders or URLs, Offtab installs it each time the
backend starts.

## If it doesn't work

Look in `~/.offtab/logs/apps/{name}.log`. It has everything your backend prints, and why Offtab
couldn't start it.
