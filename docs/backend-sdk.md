# Backend SDK reference

`offtab` lets your [backend](backends.md) call Offtab. It's there when Offtab runs your app, with
nothing to install. Your `setup` commands can use it too, if they run Node or Python.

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

To get its types in your editor, see
[Try your backend in a terminal](backends.md#try-your-backend-in-a-terminal).

## Functions

| In Node                                | In Python                                         | What it does                                                                                                 |
| -------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `isFromOfftab(request, body)`          | `is_from_offtab(method, path, headers, body=b"")` | Says whether Offtab sent a [request](backends.md#check-that-requests-come-from-offtab)                       |
| `notify({ title, body, link, route })` | `notify(title, body, link=None, route=None)`      | Sends a notification                                                                                         |
| `listNotifications()`                  | `list_notifications()`                            | Gets your app's notifications, oldest first                                                                  |
| `ackNotifications(ids)`                | `ack_notifications(ids)`                          | Marks these notifications read, or all of your app's without `ids`                                           |
| `setBadge(badge)`                      | `set_badge(badge)`                                | Shows a number or a [short word](app-sdk.md#hooks-and-functions) beside your app in the sidebar; 0 clears it |
| `getAppConfig()`                       | `get_app_config()`                                | Gets your app's settings                                                                                     |
| `setAppConfig(config)`                 | `set_app_config(config)`                          | Replaces all of your app's settings                                                                          |
| `getData(key)`                         | `get_data(key)`                                   | Gets what you saved with this key; `null` or `None` if there's nothing                                       |
| `setData(key, value)`                  | `set_data(key, value)`                            | Saves a JSON value                                                                                           |
| `deleteData(key)`                      | `delete_data(key)`                                | Deletes it                                                                                                   |
| `getSecret(key)`                       | `get_secret(key)`                                 | Gets a secret; `null` or `None` if there's nothing                                                           |
| `setSecret(key, value)`                | `set_secret(key, value)`                          | Saves some text encrypted                                                                                    |
| `deleteSecret(key)`                    | `delete_secret(key)`                              | Deletes it                                                                                                   |
| `getDataDir()`                         | `get_data_dir()`                                  | The folder for your app's data                                                                               |
| `getOfftabInfo()`                      | `get_offtab_info()`                               | Your app's `name`, Offtab's `version`, and the `platform`: `linux`, `darwin` (macOS) or `win32` (Windows)    |

- Some of these need a [permission](permissions.md).
- In Node, every function except `isFromOfftab` and `getDataDir` returns a promise.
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
- `notify` and `setBadge` need your app to be on, so they don't work in `onInstall` or `onEnable`.

## When a call fails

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
| `PERMISSION_DENIED`  | Your app needs a [permission](permissions.md); the message says which           |
| `INVALID_REQUEST`    | Something is missing, or is the wrong type                                      |
| `INVALID_CONFIG`     | The settings don't match your `configSchema`; the message says why              |
| `DATA_CORRUPT`       | The file with your app's settings, data or secrets is damaged                   |
| `SECRET_UNAVAILABLE` | Offtab can't encrypt or decrypt the secret, such as when the keychain is locked |
| `INVALID_TARGET`     | A notification has both a `link` and a `route`                                  |
| `INVALID_LINK`       | A notification's `link` isn't http or https                                     |
| `INVALID_ROUTE`      | A notification's `route` doesn't start with `/`                                 |

## Types

In TypeScript, import these from `offtab`:

| Type              | What it is                                                                      |
| ----------------- | ------------------------------------------------------------------------------- |
| `NotifyOptions`   | What `notify` takes: `title`, `body`, and a `link` or a `route`                 |
| `AppNotification` | What `listNotifications` gives a list of                                        |
| `OfftabInfo`      | What `getOfftabInfo` gives                                                      |
| `BackendRequest`  | The parts of a request that `isFromOfftab` needs: `method`, `url` and `headers` |

In Python, `offtab.Notification` and `offtab.OfftabInfo` are dictionaries with typed keys.

In both, `OfftabError` is the class of the errors [above](#when-a-call-fails).

## From another language

### Call Offtab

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

### Check a request

The `X-Offtab-Proxy` header is `{timestamp}:{signature}`. To check it:

1. Refuse it if `timestamp`, in seconds since 1970, is more than 60 seconds from now.
2. Hash the body with SHA-256. With no body, hash an empty one.
3. Join these with colons: `{timestamp}:{method}:{path and query}:{body hash}`.
4. Make an HMAC-SHA256 of that text, with `OFFTAB_SECRET` as the key.
5. Compare it to `signature` in constant time.

Both hashes are lowercase hex.
