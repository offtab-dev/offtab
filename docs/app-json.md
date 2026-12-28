# `app.json` reference

Every app has an `app.json` in its folder. It says what the app is called, which pages it has and
what it needs. If something in it is wrong, Offtab shows the reason on **Manage apps**.

New to this? Start with [Make your first app](first-app.md).

## What works today

Offtab checks every field below, but doesn't use all of them yet:

- **Not used yet:** `minOfftabVersion`, `author`, `license`, `tags`,
  `highlights`, and the screenshot and hero images.
- **`iconPath`** is only used in pop-up notifications. Use a PNG or JPEG.
- **`color`** is for your app's icon, and the [buttons and switches](styling.md#your-apps-colour) on its
  pages. Leave it out, and the pages are orange and Offtab picks the icon's colour from the app's
  `name`. The icon is grey while the app is off or has a problem.
- **`permissions`** are explained in [Permissions](permissions.md).
- **`backend`** is explained in [Add a backend](backends.md).
- **`setup`** commands can use your files, apart from [a few folders](backends.md#folders-it-cant-see).
  Offtab asks you to review them first.
- **`setup.onUninstall`** doesn't run when someone deletes your app's folder, because its files have
  gone.

## Paths

Write paths from the app's folder, with forward slashes, such as `ui/index.js`. They can't leave the
folder. Files for pages must be inside `ui/`.

<!-- Written by `pnpm docs:reference`. Change the schema in packages/manifest. -->

## Top level

| Field              | Type                                                                                                   | Default      | What it does                                                                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`             | text                                                                                                   | **required** | Identifies the app, such as "rain-check". Never change it. Lower-case letters, numbers and single hyphens, starting with a letter, up to 64 characters. |
| `version`          | text                                                                                                   | **required** | Such as "1.0.0" or "1.1.0-beta.1". Changing it runs `setup.onUpdate`.                                                                                   |
| `displayName`      | text                                                                                                   | **required** | The name people see.                                                                                                                                    |
| `description`      | text                                                                                                   | **required** | One short sentence, shown on Manage apps.                                                                                                               |
| `color`            | `"green"`, `"teal"`, `"sky"`, `"blue"`, `"purple"`, `"pink"`, `"red"`, `"brown"`, `"yellow"`, `"lime"` |              | The colour of the app's icon, and of buttons and switches on its pages.                                                                                 |
| `author`           | text                                                                                                   |              | Who made the app.                                                                                                                                       |
| `license`          | text                                                                                                   |              | Such as "MIT".                                                                                                                                          |
| `tags`             | list of text                                                                                           | `[]`         | Words that describe the app.                                                                                                                            |
| `minOfftabVersion` | text                                                                                                   |              | The oldest Offtab the app works with.                                                                                                                   |
| `ui`               | object                                                                                                 |              | The app's pages.                                                                                                                                        |
| `backend`          | object                                                                                                 |              | A program that runs in the background.                                                                                                                  |
| `permissions`      | object                                                                                                 |              | What the app needs to use.                                                                                                                              |
| `setup`            | object                                                                                                 |              | Shell commands that run in the app folder.                                                                                                              |
| `iconPath`         | text                                                                                                   |              | An image for the app's icon.                                                                                                                            |
| `highlights`       | list of text                                                                                           | `[]`         | Short lines about what the app does.                                                                                                                    |
| `screenshots`      | list of text                                                                                           | `[]`         | Images of the app.                                                                                                                                      |
| `screenshotsDark`  | list of text                                                                                           | `[]`         | The same, in the dark theme.                                                                                                                            |
| `heroImage`        | text                                                                                                   |              | A large image of the app.                                                                                                                               |
| `heroImageDark`    | text                                                                                                   |              | The same, in the dark theme.                                                                                                                            |

## `ui`

| Field       | Type                 | Default      | What it does                                                                    |
| ----------- | -------------------- | ------------ | ------------------------------------------------------------------------------- |
| `entry`     | text                 |              | The JavaScript file for the pages. Needed unless each has its own `entryPoint`. |
| `pages`     | list of objects      | **required** | One or more pages.                                                              |
| `isolation` | `"none"`, `"shadow"` | `"none"`     | "shadow" keeps the app's styles separate from Offtab's.                         |
| `styles`    | list of text         | `[]`         | Stylesheets for an isolated app.                                                |

## `ui.pages[]`

| Field           | Type          | Default      | What it does                                                                                                                       |
| --------------- | ------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `route`         | text          | **required** | The page's address in the app, such as "/" or "/settings". Letters, numbers, "-" and "_" between slashes. Each page needs its own. |
| `label`         | text          | **required** | The page's name in the title bar.                                                                                                  |
| `icon`          | text          |              | A Lucide icon name, such as "CloudRain".                                                                                           |
| `entryPoint`    | text          |              | Used instead of `ui.entry` for this page.                                                                                          |
| `mountFunction` | text          |              | The name of the function to call, if it isn't `mount`.                                                                             |
| `settings`      | true or false | `false`      | True for the app's own Settings page. **Manage apps** links to it.                                                                 |

## `backend`

| Field         | Type                           | Default      | What it does                                                   |
| ------------- | ------------------------------ | ------------ | -------------------------------------------------------------- |
| `entryPoint`  | text                           | **required** | The file to run.                                               |
| `type`        | `"node"`, `"python"`, `"exec"` |              | How to run it. Worked out from the file if left out.           |
| `port`        | text or whole number           | `"auto"`     | "auto" picks a free port. Or give a number from 1024 to 65535. |
| `healthCheck` | text                           | `"/health"`  | The path Offtab asks to see if the backend is ready.           |

## `permissions`

| Field           | Type          | Default | What it does                                                                            |
| --------------- | ------------- | ------- | --------------------------------------------------------------------------------------- |
| `notifications` | true or false | `false` | Send notifications.                                                                     |
| `storage`       | true or false | `false` | Save data on the computer.                                                              |
| `secrets`       | true or false | `false` | Store secrets, such as access tokens.                                                   |
| `backend`       | true or false | `false` | Run a program in the background.                                                        |
| `network`       | list of text  | `[]`    | Host names the app's pages connect to, such as "api.github.com". No "https://" or port. |

## `setup`

| Field              | Type         | Default | What it does                                                              |
| ------------------ | ------------ | ------- | ------------------------------------------------------------------------- |
| `onInstall`        | text         |         | Runs the first time the app is turned on.                                 |
| `onUpdate`         | text         |         | Runs when `version` changes.                                              |
| `onEnable`         | text         |         | Runs each time the app is turned on.                                      |
| `onDisable`        | text         |         | Runs each time the app is turned off.                                     |
| `onUninstall`      | text         |         | Runs when the user changes to an apps folder without the app.             |
| `onEnableTimeout`  | whole number | `30`    | Seconds `onEnable` may take, up to 300.                                   |
| `onDisableTimeout` | whole number | `30`    | Seconds `onDisable` may take, up to 300.                                  |
| `configSchema`     | object       |         | A JSON Schema for the app's settings: their defaults, and what's allowed. |
