# `app.json` reference

Every app has an `app.json` in its folder. It says what the app is called, which pages it has and
what it needs. If something in it is wrong, Offtab shows the reason on **Manage apps**.

New to this? Start with [Make your first app](first-app.md).

## What works today

Offtab checks every field below, but doesn't use all of them yet:

- **Not used yet:** `crons`, `ui.pages[].settings`,
  `setup.configSchema`, `minOfftabVersion`, `author`, `license`, `tags`, `highlights`,
  and the screenshot and hero images.
- **`iconPath`** is only used in pop-up notifications. Use a PNG or JPEG.
- **`permissions`** are shown when you turn an app on, but Offtab doesn't enforce them. An app with a
  `backend` always asks to run one.
- **`backend`** runs, but pages can't send it requests yet. See [Add a backend](backends.md).
- **`setup`** commands run with full access to your files. Offtab asks you to review them first.
- **`setup.onUninstall`** doesn't run yet.

## Paths

Write paths from the app's folder, with forward slashes, such as `ui/index.js`. They can't leave the
folder. Files for pages must be inside `ui/`.

<!-- Written by `pnpm docs:reference`. Change the schema in packages/manifest. -->

## Top level

| Field              | Type            | Default      | What it does                                        |
| ------------------ | --------------- | ------------ | --------------------------------------------------- |
| `name`             | text            | **required** | Identifies the app. Never change it.                |
| `version`          | text            | **required** | Such as "1.0.0". Changing it runs `setup.onUpdate`. |
| `displayName`      | text            | **required** | The name people see.                                |
| `description`      | text            | **required** | One short sentence, shown on Manage apps.           |
| `author`           | text            |              | Who made the app.                                   |
| `license`          | text            |              | Such as "MIT".                                      |
| `tags`             | list of text    | `[]`         | Words that describe the app.                        |
| `minOfftabVersion` | text            |              | The oldest Offtab the app works with.               |
| `ui`               | object          |              | The app's pages.                                    |
| `backend`          | object          |              | A program that runs in the background.              |
| `crons`            | list of objects | `[]`         | Jobs that run on a schedule.                        |
| `permissions`      | object          |              | What the app needs to use.                          |
| `setup`            | object          |              | Shell commands that run in the app folder.          |
| `iconPath`         | text            |              | An image for the app's icon.                        |
| `highlights`       | list of text    | `[]`         | Short lines about what the app does.                |
| `screenshots`      | list of text    | `[]`         | Images of the app.                                  |
| `screenshotsDark`  | list of text    | `[]`         | The same, in the dark theme.                        |
| `heroImage`        | text            |              | A large image of the app.                           |
| `heroImageDark`    | text            |              | The same, in the dark theme.                        |

## `ui`

| Field       | Type                 | Default      | What it does                                                                    |
| ----------- | -------------------- | ------------ | ------------------------------------------------------------------------------- |
| `entry`     | text                 |              | The JavaScript file for the pages. Needed unless each has its own `entryPoint`. |
| `pages`     | list of objects      | **required** | One or more pages.                                                              |
| `sidebar`   | object               |              | Where the app goes in the sidebar.                                              |
| `isolation` | `"none"`, `"shadow"` | `"none"`     | "shadow" keeps the app's styles separate from Offtab's.                         |
| `styles`    | list of text         | `[]`         | Stylesheets for an isolated app.                                                |

## `ui.pages[]`

| Field           | Type          | Default      | What it does                                               |
| --------------- | ------------- | ------------ | ---------------------------------------------------------- |
| `route`         | text          | **required** | The page's address in the app, such as "/" or "/settings". |
| `label`         | text          | **required** | The page's name in the sidebar.                            |
| `icon`          | text          |              | A Lucide icon name, such as "CloudRain".                   |
| `entryPoint`    | text          |              | Used instead of `ui.entry` for this page.                  |
| `mountFunction` | text          |              | The name of the function to call, if it isn't `mount`.     |
| `settings`      | true or false | `false`      | True for the app's Settings page.                          |

## `ui.sidebar`

| Field     | Type   | Default  | What it does                       |
| --------- | ------ | -------- | ---------------------------------- |
| `section` | text   | `"Apps"` | The heading to list the app under. |
| `order`   | number | `10`     | Lower numbers come first.          |

## `backend`

| Field         | Type                           | Default      | What it does                                         |
| ------------- | ------------------------------ | ------------ | ---------------------------------------------------- |
| `entryPoint`  | text                           | **required** | The file to run.                                     |
| `type`        | `"node"`, `"python"`, `"exec"` |              | How to run it. Worked out from the file if left out. |
| `port`        | text or whole number           | `"auto"`     | "auto" picks a free port.                            |
| `healthCheck` | text                           | `"/health"`  | The path Offtab asks to see if the backend is ready. |

## `crons[]`

| Field                       | Type          | Default      | What it does                                                             |
| --------------------------- | ------------- | ------------ | ------------------------------------------------------------------------ |
| `name`                      | text          | **required** | Unique within the app.                                                   |
| `every`                     | whole number  |              | Seconds between runs. Use this or `cron_expr`.                           |
| `cron_expr`                 | text          |              | When to run, such as "0 9 * * 1-5". Use this or `every`.                 |
| `script`                    | text          |              | A file and function, such as "jobs/check.js:run". Use this or `command`. |
| `command`                   | text          |              | A shell command. Use this or `script`.                                   |
| `timezone`                  | text          |              | Defaults to the computer's timezone.                                     |
| `timeout`                   | whole number  | `1800`       | Seconds a run may take.                                                  |
| `enabled`                   | true or false | `true`       | False adds the job paused.                                               |
| `silent`                    | true or false | `false`      | True notifies only on failure, or when the job calls notify().           |
| `auto_pause_after_failures` | whole number  | `5`          | Failed runs in a row before the job pauses. 0 means never.               |

## `permissions`

| Field           | Type          | Default | What it does                                         |
| --------------- | ------------- | ------- | ---------------------------------------------------- |
| `notifications` | true or false | `false` | Send notifications.                                  |
| `storage`       | true or false | `false` | Save data on the computer.                           |
| `secrets`       | true or false | `false` | Store secrets, such as access tokens.                |
| `schedules`     | true or false | `false` | Run jobs on a schedule.                              |
| `backend`       | true or false | `false` | Run a program in the background.                     |
| `network`       | list of text  | `[]`    | Hosts the app connects to, such as "api.github.com". |

## `setup`

| Field              | Type         | Default | What it does                              |
| ------------------ | ------------ | ------- | ----------------------------------------- |
| `onInstall`        | text         |         | Runs the first time the app is turned on. |
| `onUpdate`         | text         |         | Runs when `version` changes.              |
| `onEnable`         | text         |         | Runs each time the app is turned on.      |
| `onDisable`        | text         |         | Runs each time the app is turned off.     |
| `onUninstall`      | text         |         | Runs when the app is removed.             |
| `onEnableTimeout`  | whole number | `30`    | Seconds `onEnable` may take, up to 300.   |
| `onDisableTimeout` | whole number | `30`    | Seconds `onDisable` may take, up to 300.  |
| `configSchema`     | object       |         | A JSON Schema for the app's config.       |
