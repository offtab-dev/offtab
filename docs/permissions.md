# Permissions

An app asks for what it needs in `app.json`. The user agrees before the app runs, and can change their
mind later.

```json
"permissions": { "notifications": true, "network": ["api.github.com"] }
```

## What you can ask for

| Permission      | What the user sees              | What needs it                                                                                         |
| --------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `notifications` | Send you notifications          | `notify`                                                                                              |
| `storage`       | Save data on this computer      | The [settings and data](app-sdk.md#settings-and-data) functions                                       |
| `secrets`       | Store secrets                   | The [secret](app-sdk.md#secrets) functions, and `SettingsSecret`                                      |
| `backend`       | Run a program in the background | A [backend](backends.md)                                                                              |
| `network`       | Connect to the internet         | The page SDK's [`fetch`](app-sdk.md#websites-and-apis). It's a list of hosts, which the user sees too |

- Pages and backends have the same permissions.
- Everything else works without one, such as badges, the theme, and listing your app's notifications.
- An app with a `backend` always asks to run it, even if you leave the permission out.
- `network` is only for pages. A backend or a setup command can connect to anything.
- Ask only for what you use. People read the list before they turn your app on.

## When Offtab asks

- **The first time your app is turned on.** The user sees its permissions and the exact `setup`
  commands.
- **When it asks for more**, such as a new permission, another host or a changed `setup` command. If your
  app is on, it keeps running with what the user agreed to before. The new parts don't work until they
  choose **Review permissions** on the app's page in **Manage apps**.

Offtab doesn't ask again when your app asks for less.

## When one is turned off

The user can turn off each permission on the app's page in **Manage apps**, while your app stays on.

- **`backend`:** the backend stops, and your page's requests to it get a 503.
- **The others:** the next call that needs it fails with `PERMISSION_DENIED`. The message says why:

| The message                                            | What to do                                  |
| ------------------------------------------------------ | ------------------------------------------- |
| `Add "storage": true to "permissions" in app.json.`    | You forgot to ask for it                    |
| `The user hasn't agreed to "storage" yet. …`           | Review your app in **Manage apps**          |
| `The user turned off this app's "storage" permission.` | Carry on without it. The user already knows |

This can happen at any time, so handle the error in [your page](app-sdk.md#when-a-call-fails) and
[your backend](backend-sdk.md#when-a-call-fails).

## What they can't do

Permissions show what an app means to do. They don't make it safe to run an app you don't trust.

- **Pages share one window.** A page that sets out to get around them can. For example, it could pretend
  to be another app, and call that app's hosts.
- **A backend is a program like any other.** It can use the internet and the user's files, apart from
  [a few folders](backends.md#folders-it-cant-see). So can setup commands, and
  the install scripts of the app's [npm packages](react.md#packages).

Only turn on apps you trust.
