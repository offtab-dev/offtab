# Add a backend

A backend is a program that runs while your app is on, even when its page is closed. Write it in
JavaScript, TypeScript or Python, or use any program that runs on the computer.

To start from a whole app, copy [Hello Node](../examples/hello-node) or
[Hello Python](../examples/hello-python).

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

## Call it from your page

Use `fetch` with `offtab://apps/{name}/api/` and a path:

```js
const response = await fetch('offtab://apps/hello/api/scores?team=8');
const scores = await response.json();
```

Your backend gets the path from `/api/` on, here `/api/scores?team=8`. Any method, headers and body
work. The answer arrives as your backend sends it, so you can stream.

If your backend isn't running, or drops the request, the status is 503. The body is JSON with a
`code` of `BACKEND_UNAVAILABLE` and a `message`.

## Check that requests come from Offtab

Other programs on the computer can reach your port too. Offtab signs each request from your page, so
your backend can refuse the rest. The health check isn't signed.

`offtab` is there when Offtab starts your backend, with nothing to install. In Node:

```js
import { createServer } from 'node:http';
import { buffer } from 'node:stream/consumers';
import { isFromOfftab } from 'offtab';

const server = createServer(async (request, response) => {
  const body = await buffer(request).catch(() => null);
  if (!body) return; // The request was dropped halfway.
  if (request.url === '/health') return response.end('ok');
  if (!isFromOfftab(request, body)) return response.writeHead(401).end();
  response.end('Hello');
});
server.listen(Number(process.env.PORT), '127.0.0.1');
```

In Python:

```python
import os
from http.server import BaseHTTPRequestHandler, HTTPServer
from socketserver import TCPServer

import offtab


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        is_health_check = self.path == "/health"
        if not is_health_check and not offtab.is_from_offtab(self.command, self.path, self.headers):
            self.send_error(401)
            return
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"Hello")


class Server(HTTPServer):
    # HTTPServer looks up the computer's name here, which can stall on macOS.
    def server_bind(self):
        TCPServer.server_bind(self)
        self.server_name, self.server_port = self.server_address


Server(("127.0.0.1", int(os.environ["PORT"])), Handler).serve_forever()
```

The `Server` class skips a name lookup that `HTTPServer` makes before it listens. The lookup can
stall on macOS, and Offtab gives a backend 30 seconds to start.

For a request with a body, pass it as the last argument, as bytes. Both need the path and the body
exactly as they arrived, before a framework decodes or parses them. In Express, for example, use
`request.originalUrl`.

### In another language

The `X-Offtab-Proxy` header is `{timestamp}:{signature}`. To check it:

1. Refuse it if `timestamp`, in seconds since 1970, is more than 60 seconds from now.
2. Hash the body with SHA-256. With no body, hash an empty one.
3. Join these with colons: `{timestamp}:{method}:{path and query}:{body hash}`.
4. Make an HMAC-SHA256 of that text, with `OFFTAB_SECRET` as the key.
5. Compare it to `signature` in constant time.

Both hashes are lowercase hex.

## Call Offtab

`offtab` can call Offtab too. So far, it can tell you which version is running. In Node:

```js
import { getOfftabInfo } from 'offtab';

const { version, platform } = await getOfftabInfo();
```

In Python:

```python
import offtab

version = offtab.get_offtab_info()["version"]
```

This works in your backend, and in `setup` commands that run Node or Python. A call that fails gives
an `OfftabError`. Its `code` says why:

| Code                 | What it means                         |
| -------------------- | ------------------------------------- |
| `NOT_IN_OFFTAB`      | Offtab didn't start this program      |
| `OFFTAB_UNREACHABLE` | Offtab didn't answer                  |
| `WRONG_TOKEN`        | The `setup` command has already ended |

## Try your backend in a terminal

Offtab provides `offtab` when it runs your app. To start your backend yourself, such as in a test,
your terminal needs to find it too. So does your editor, to show its types.

In Node, install it as a package. It isn't on npm yet, so install it from a copy of Offtab's source,
after `pnpm install` there:

```sh
npm install --save-dev ../offtab/packages/client-node
```

In Python, there's nothing to install. Offtab keeps the module in `~/.offtab/lib/python`. Add that
folder to your editor's Python paths. In VS Code, that's `python.analysis.extraPaths`, with the
folder's full path.

Then start your backend with the variables it uses. On Linux and macOS:

```sh
PORT=4000 OFFTAB_DATA_DIR=/tmp node server.js
PORT=4000 OFFTAB_DATA_DIR=/tmp PYTHONPATH=~/.offtab/lib/python python3 server.py
```

Offtab isn't choosing a port here, so pick any free one.

Two things are different there:

- Calls to Offtab fail with `NOT_IN_OFFTAB`.
- `isFromOfftab` and `is_from_offtab` are always false, because nothing signs the requests.

To answer unsigned requests while you test, skip the check when there's no secret. Offtab always
sets one:

```js
const isAllowed = !process.env.OFFTAB_SECRET || isFromOfftab(request, body);
```

Any program or web page on the computer can then call your backend, so stop it when you've finished.

## When it starts and stops

- It starts when your app is turned on, and each time Offtab starts.
- It starts again when `version`, or anything in `backend`, changes. After other edits, turn your
  app off and on.
- It has 30 seconds to answer the health check.
- If it stops or fails, Offtab starts it again after 1 second, then 2, then 4, up to 5 minutes.
- It stops when your app is turned off or Offtab quits. On Linux and macOS it gets `SIGTERM`, then 5
  seconds to finish. On Windows it's stopped at once.
- If Offtab crashes, your backend is stopped too. On Windows, programs it started may keep running.
- If you add a backend to an app that's already on, turn the app off and on to review it.

## Python

Python 3.10 or newer must be installed. Offtab uses the first of these that fits:

1. If your app has a `requirements.txt`, Offtab installs those packages for your app only. It
   installs them again when the file or the Python version changes.
2. If your app has a `.venv` that works, Offtab uses that.
3. Otherwise, it uses the computer's Python.

If `requirements.txt` points to other files, folders or URLs, Offtab installs it each time the
backend starts.

## See how it's doing

A dot beside your app, in the sidebar and in **Manage apps**, shows whether its backend is running,
starting, failing or stopped. Choose your app in **Manage apps** to start, stop or restart the
backend, and to read its log.

The log shows everything your backend prints, and why Offtab couldn't start it. It has the last
1,000 lines. The files are in `~/.offtab/logs/apps`.

A backend you stop stays stopped until you start it, turn its app off and on, or restart Offtab.
