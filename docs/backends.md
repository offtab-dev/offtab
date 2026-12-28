# Add a backend

A backend is a program that runs while your app is on, even when its page is closed. Write it in
JavaScript, TypeScript or Python, or use any program that runs on the computer.

To start from a whole app, copy [Hello Node](../examples/hello-node) or
[Hello Python](../examples/hello-python). [Matchday](../examples/matchday) and
[Merge Ready](../examples/merge-ready) are bigger, with a timer and notifications.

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
| `OFFTAB_SOCKET`   | Where to [call Offtab](#call-offtab)                              |
| `OFFTAB_TOKEN`    | Says which app is calling. It changes each time                   |

## Call it from your page

Use `fetch` with `offtab://apps/{name}/api/` and a path:

```js
const response = await fetch('offtab://apps/hello/api/scores?team=8');
const scores = await response.json();
```

Your backend gets the path from `/api/` on, here `/api/scores?team=8`. Any method, headers and body
work. The answer arrives as your backend sends it, so you can stream.

While your backend is starting, such as after a restart, requests wait up to 10 seconds for it. If it
isn't running after that, or drops the request, the status is 503. The body is JSON with a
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

Your backend can send notifications and show a number in the sidebar, even when your page is closed.
In Node:

```js
import { notify, setBadge } from 'offtab';

await notify({ title: 'Goal', body: 'Everton 1-0', route: '/scores' });
await setBadge(3);
```

In Python:

```python
import offtab

offtab.notify("Goal", "Everton 1-0", route="/scores")
offtab.set_badge(3)
```

| In Node                                | In Python                                    | What it does                                                                                                 |
| -------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `notify({ title, body, link, route })` | `notify(title, body, link=None, route=None)` | Sends a notification                                                                                         |
| `listNotifications()`                  | `list_notifications()`                       | Gets your app's notifications, oldest first                                                                  |
| `ackNotifications(ids)`                | `ack_notifications(ids)`                     | Marks these notifications read, or all of your app's without `ids`                                           |
| `setBadge(badge)`                      | `set_badge(badge)`                           | Shows a number or a [short word](app-sdk.md#hooks-and-functions) beside your app in the sidebar; 0 clears it |
| `getAppConfig()`                       | `get_app_config()`                           | Gets your app's settings                                                                                     |
| `setAppConfig(config)`                 | `set_app_config(config)`                     | Replaces all of your app's settings                                                                          |
| `getData(key)`                         | `get_data(key)`                              | Gets what you saved with this key; `null` or `None` if there's nothing                                       |
| `setData(key, value)`                  | `set_data(key, value)`                       | Saves a JSON value                                                                                           |
| `deleteData(key)`                      | `delete_data(key)`                           | Deletes it                                                                                                   |
| `getSecret(key)`                       | `get_secret(key)`                            | Gets a secret; `null` or `None` if there's nothing                                                           |
| `setSecret(key, value)`                | `set_secret(key, value)`                     | Saves some text encrypted                                                                                    |
| `deleteSecret(key)`                    | `delete_secret(key)`                         | Deletes it                                                                                                   |
| `getDataDir()`                         | `get_data_dir()`                             | The folder for your app's data                                                                               |
| `getOfftabInfo()`                      | `get_offtab_info()`                          | Offtab's `version`, and the `platform` it runs on                                                            |

- [Notifications](app-sdk.md#notifications) follow the same rules as your page's. In Python, each one
  in the list has `created_at` and `is_read`, and `link` and `route` are `None` when they aren't set.
- [Settings and data](app-sdk.md#settings-and-data) are the same ones your page uses, with the same
  rules.
- Use [secrets](app-sdk.md#secrets) for passwords and tokens. Only your backend can read them, so
  don't send one to your page, and never print it: what you print goes in your app's log.
- Your data folder is for your own files. Offtab keeps settings and data there in `config.json` and
  `data.json`, so don't use those names.
- One call can have up to a million characters. Put anything bigger in a file.
- Your page and your backend share one badge, so the last one to set it wins.
- In Node, every function except `getDataDir` returns a promise.
- `setup` commands that run Node or Python can use these too. `notify` and `setBadge` need your app
  to be on, so they don't work in `onInstall` or `onEnable`.
- Add the [permissions](app-json.md#permissions) you need: `notifications` for `notify`, `storage` for
  settings and data, and `secrets` for secrets.

### When a call fails

Any call can fail, such as when the user turns off a permission. An error that you don't catch can
stop your backend, so catch it and print it. What you print goes in your app's log. In Node:

```js
const sendGoal = async () => {
  try {
    await notify({ title: 'Goal', body: 'Everton 1-0' });
  } catch (error) {
    console.error(`Couldn't send a notification: ${error.message}`);
  }
};
```

In Python:

```python
import sys

try:
    offtab.notify("Goal", "Everton 1-0")
except offtab.OfftabError as error:
    print(f"Couldn't send a notification: {error}", file=sys.stderr)
```

Catch each call that your backend can do without on its own, as above. Then a notification that's
refused doesn't stop the rest of the work.

The error is an `OfftabError`. Its `code` says why:

| Code                 | What it means                                                                   |
| -------------------- | ------------------------------------------------------------------------------- |
| `NOT_IN_OFFTAB`      | Offtab didn't start this program                                                |
| `OFFTAB_UNREACHABLE` | Offtab didn't answer                                                            |
| `WRONG_TOKEN`        | The program Offtab started has ended                                            |
| `APP_UNAVAILABLE`    | Your app isn't on, or Offtab can't read its `app.json`                          |
| `PERMISSION_DENIED`  | Your app needs a [permission](app-json.md#permissions); the message says which  |
| `INVALID_REQUEST`    | Something is missing, or is the wrong type                                      |
| `INVALID_CONFIG`     | The settings don't match your `configSchema`; the message says why              |
| `DATA_CORRUPT`       | The file with your app's settings, data or secrets is damaged                   |
| `SECRET_UNAVAILABLE` | Offtab can't encrypt or decrypt the secret, such as when the keychain is locked |
| `INVALID_TARGET`     | A notification has both a `link` and a `route`                                  |
| `INVALID_LINK`       | A notification's `link` isn't http or https                                     |
| `INVALID_ROUTE`      | A notification's `route` doesn't start with `/`                                 |

### Call it from another language

Connect to `OFFTAB_SOCKET`. It's a Unix socket on Linux and macOS, and a named pipe on Windows. Send
one line of JSON, in UTF-8, that ends with a line break:

```json
{ "version": 1, "id": 1, "token": "...", "method": "app.setBadge", "params": { "badge": 3 } }
```

`token` is `OFFTAB_TOKEN`. `id` is any number. Offtab answers with one line that has the same `id`,
and either a `result` or an `error`:

```json
{ "id": 1, "result": null }
{ "id": 1, "error": { "code": "APP_UNAVAILABLE", "message": "That app isn't on." } }
```

You can send several calls on one connection. The answers may come in a different order.

| Method                  | `params`                           | `result`                                                                     |
| ----------------------- | ---------------------------------- | ---------------------------------------------------------------------------- |
| `app.notify`            | `title`, `body`, `link` or `route` | `null`                                                                       |
| `app.listNotifications` | Leave it out                       | A list with `id`, `title`, `body`, `link`, `route`, `createdAt` and `isRead` |
| `app.ackNotifications`  | `ids`, or `{}` for all             | `null`                                                                       |
| `app.setBadge`          | `badge`                            | `null`                                                                       |
| `app.getConfig`         | Leave it out                       | The settings                                                                 |
| `app.setConfig`         | `config`                           | `null`                                                                       |
| `app.getData`           | `key`                              | The value, or `null`                                                         |
| `app.setData`           | `key` and `value`                  | `null`                                                                       |
| `app.deleteData`        | `key`                              | `null`                                                                       |
| `app.getSecret`         | `key`                              | The text, or `null`                                                          |
| `app.setSecret`         | `key` and `value`                  | `null`                                                                       |
| `app.deleteSecret`      | `key`                              | `null`                                                                       |
| `app.getInfo`           | Leave it out                       | `name`, `version` and `platform`                                             |

Leave out a `link`, `route` or `ids` that you don't need. Don't send `null`.

## Do something regularly

Offtab has no scheduler, so use a timer in your backend. It keeps running while your page is closed
and while Offtab is in the tray. In Node:

```js
const CHECK_EVERY_MS = 10 * 60 * 1000;

const checkForever = async () => {
  try {
    await check();
  } catch (error) {
    console.error(error);
  }
  setTimeout(checkForever, CHECK_EVERY_MS);
};
checkForever();
```

In Python:

```python
import threading
import time
import traceback

CHECK_EVERY_SECONDS = 10 * 60


def check_forever():
    while True:
        try:
            check()
        except Exception:
            traceback.print_exc()
        time.sleep(CHECK_EVERY_SECONDS)


threading.Thread(target=check_forever, daemon=True).start()
```

- Each check starts after the last one ends, so they never overlap.
- Catch errors, as above. Otherwise one failed check can stop your backend.
- A timer can stop while the computer sleeps, so a long one may end late. To avoid that, look at the
  clock every minute, as [Matchday](../examples/matchday/lib/check-forever.js) does.
- Nothing runs while Offtab is closed or the computer sleeps. Save what you last saw
  with `setData`, and work out what has changed since.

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
- If you add a backend to an app that's already on, choose **Review permissions** on its page in
  **Manage apps**. The backend starts once you approve it.

## Folders it can't see

Offtab hides some folders from your backend, your setup commands and anything they start:

- `~/.gnupg`, `~/.docker`, `~/.azure` and `~/.config/gcloud`
- `~/.offtab/secrets`, where Offtab keeps every app's [secrets](app-sdk.md#secrets)

Everything else is there as usual, such as `~/.ssh` and `~/.aws`. The user can change this under
**Sandbox** in Offtab's settings:

| Level      | What it hides                                                                                    |
| ---------- | ------------------------------------------------------------------------------------------------ |
| **Auto**   | The folders above                                                                                |
| **Strict** | Also `~/.ssh`, `~/.aws`, `~/.kube` and `~/.config/gh`, and on Linux the user's D-Bus and systemd |
| **Off**    | Nothing                                                                                          |

- On Linux, hidden folders look empty. Your programs can write to them, but the files go when the program
  stops. On macOS, opening them fails with "Operation not permitted".
- Your programs run as the user, but `sudo` and other programs that need more rights don't work.
- Docker Desktop is reached through a file in `~/.docker`, so your programs can only use it with the
  sandbox **Off**.
- On Linux, **Strict** also stops programs that use D-Bus, such as `notify-send` and the keyring.
- On macOS, programs that use `sandbox-exec` themselves don't work, such as `swift build`.
- Nothing is hidden on Windows, or on Linux systems that turn off user namespaces, such as Ubuntu
  24.04. Your app still works, and its page in **Manage apps** says so.
- This keeps credentials out of the way, but a program that sets out to get round it can. Only turn on
  apps you trust.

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
starting, failing or stopping. Choose your app in **Manage apps** to read its log.

After an edit, [restart your app](first-app.md#change-it). This also starts a failing backend again
straight away.

The log shows everything your backend prints, and why Offtab couldn't start it. It has the last
1,000 lines. The files are in `~/.offtab/logs/apps`.

To stop a backend, turn its app off. To keep the app on without it, turn off **Run a program in the
background** on the app's page in **Manage apps**.
