# App SDK reference

`@offtab/app-sdk` connects a page to Offtab. Offtab provides it when your app runs, so there's nothing to
add to your app. If you use [your own build](react.md#use-your-own-build), mark it as external.

## Install it

You only need the package for its types, or for its [Tailwind theme](styling.md#use-tailwind) in your own
build. It isn't on npm yet, so pack it from a copy of Offtab's source, after `pnpm install` there. In your app's folder, with
Offtab's source beside it:

```sh
pnpm --dir ../offtab/packages/app-sdk pack --pack-destination "$PWD"
npm install --save-dev ./offtab-app-sdk-0.1.0.tgz
```

The [starter template](react.md#start-from-the-template) does this for you.

For the types of the stylesheets and images you import, add `@offtab/app-sdk/assets` to `types` in your
`tsconfig.json`.

## Hooks and functions

| In React               | In `mount(element, context)`      | What it does                                                               |
| ---------------------- | --------------------------------- | -------------------------------------------------------------------------- |
| `useAppInfo()`         | `context.app`                     | The app's `name`, `displayName` and `version`                              |
| `useTheme()`           | `context.getTheme()`              | `"dark"` or `"light"`                                                      |
|                        | `context.onThemeChange(listener)` | Calls `listener(theme)`; returns a function that stops it                  |
| `useNavigate()`        | `context.navigate(route)`         | Opens another of your pages, such as `/settings`                           |
| `useNavBadge(badge)`   | `context.setNavBadge(badge)`      | Shows a number or short word beside your app in the sidebar; 0 clears it   |
| `useNotifications()`   | `context`                         | [Sends and reads notifications](#notifications)                            |
| `useStorage()`         | `context`                         | [Saves settings and data](#settings-and-data)                              |
| `useSecrets()`         | `context`                         | [Saves passwords and tokens](#secrets)                                     |
| `useNetwork()`         | `context`                         | [Calls websites and APIs](#websites-and-apis)                              |
| `usePortalContainer()` | `context.portalContainer`         | Where to put menus and dialogs, so your app's colour and styles reach them |
| `loadFonts(fonts)`     | `loadFonts(fonts)`                | Loads [fonts](styling.md#fonts) from your app's files                      |

A badge can be a whole number, or up to 8 characters, such as "Live". Offtab cuts longer text. Your
[backend](backend-sdk.md) can set the same badge. A badge stays after your page closes.
It goes when your app is turned off or Offtab restarts. Without a badge, your app shows how many of
its notifications are unread.

## In React

```jsx
import { useAppInfo, useNavBadge, useNavigate, useTheme } from '@offtab/app-sdk';

const Inbox = () => {
  const { displayName } = useAppInfo();
  const theme = useTheme();
  const navigate = useNavigate();
  useNavBadge(3);

  return (
    <button onClick={() => navigate('/settings')}>
      {displayName} in the {theme} theme
    </button>
  );
};

export default Inbox;
```

If your page exports `mount` and renders React itself, wrap it so the hooks work:

```jsx
import { OfftabProvider } from '@offtab/app-sdk';
import { createRoot } from 'react-dom/client';

export const mount = (element, context) => {
  const root = createRoot(element);
  root.render(
    <OfftabProvider context={context}>
      <Inbox />
    </OfftabProvider>,
  );
  return () => root.unmount();
};
```

This needs Offtab's copy of React too.

## Without React

```js
export const mount = (element, context) => {
  const showTheme = () => {
    element.textContent = `${context.app.displayName} in the ${context.getTheme()} theme`;
  };
  showTheme();
  return context.onThemeChange(showTheme);
};
```

## Notifications

A notification pops up on the desktop and stays in Offtab's notifications panel. In React, get these
functions from `useNotifications()`. In `mount(element, context)`, they're on `context`.

| Function                               | What it does                                                                      |
| -------------------------------------- | --------------------------------------------------------------------------------- |
| `notify({ title, body, link, route })` | Sends a notification                                                              |
| `listNotifications()`                  | Gets your app's notifications, oldest first                                       |
| `ackNotifications(ids)`                | Marks these notifications read, or all of your app's without `ids`                |
| `onNotification(listener)`             | Calls `listener(notification)` for each new one; returns a function that stops it |

```jsx
import { Button, useNotifications } from '@offtab/app-sdk';

const Scores = () => {
  const { notify } = useNotifications();
  const sendGoal = () => notify({ title: 'Goal', body: 'Everton 1-0', route: '/scores' });

  return <Button onClick={sendGoal}>Test the goal alert</Button>;
};

export default Scores;
```

- `title` and `body` are required. Offtab cuts a title at 100 characters and a body at 1,000.
- Clicking a notification opens its `link` in the browser, or its `route` in Offtab. Give one or the
  other. With neither, it opens your app's first page.
- A `link` must be http or https. A `route` starts with `/`.
- Each notification in the list has an `id`, `title`, `body`, `createdAt` (milliseconds since 1970)
  and `isRead`, and its `link` or `route`.
- `onNotification` also hears about the ones your page sends. Stop it when your page closes.
- The first three return promises, which fail if something is wrong, such as a `link` that isn't
  allowed. [Handle the error](#when-a-call-fails).
- Offtab keeps notifications for 30 days, up to 1,000 across all apps. The user can change both.
- To use `notify`, add `"notifications": true` to your [permissions](permissions.md).

## Settings and data

Offtab saves these on the computer for your page and your [backend](backend-sdk.md), which
share them. In React, get these functions from `useStorage()`. In `mount(element, context)`, they're
on `context`. They all return promises.

| Function               | What it does                                                  |
| ---------------------- | ------------------------------------------------------------- |
| `getAppConfig()`       | Gets your app's settings, or `{}` if there are none           |
| `setAppConfig(config)` | Replaces all of your app's settings                           |
| `getData(key)`         | Gets what you saved with this key, or `null`                  |
| `setData(key, value)`  | Saves something that isn't a setting, such as a list of notes |
| `deleteData(key)`      | Deletes it                                                    |

```jsx
import { Input, useStorage } from '@offtab/app-sdk';
import { useEffect, useState } from 'react';

const TeamSetting = () => {
  const { getAppConfig, setAppConfig } = useStorage();
  const [config, setConfig] = useState(null);

  useEffect(() => {
    getAppConfig().then(setConfig);
  }, [getAppConfig]);

  const saveTeam = async (event) => {
    const changed = { ...config, team: event.target.value };
    setConfig(changed);
    await setAppConfig(changed);
  };

  if (!config) return null;
  return <Input aria-label="Team" value={config.team ?? ''} onChange={saveTeam} />;
};

export default TeamSetting;
```

- `setAppConfig` replaces everything, so pass the settings you want to keep too.
- A call can fail, so [handle the error](#when-a-call-fails). The example leaves this out.
- Values must be JSON: text, numbers, `true`, `false`, `null`, lists and objects.
- They're kept when your app is updated or turned off.
- Don't save passwords or tokens here, because these files aren't encrypted. Use
  [secrets](#secrets).
- Add `"storage": true` to your [permissions](permissions.md).

### Defaults and checks

Describe your settings with a [JSON Schema](https://json-schema.org/learn) in `app.json`:

```json
"setup": {
  "configSchema": {
    "type": "object",
    "properties": {
      "team": { "type": "string", "default": "Everton" },
      "minutes": { "type": "integer", "minimum": 2, "default": 10 }
    }
  }
}
```

- `getAppConfig` fills in the defaults of settings that aren't saved. For defaults inside an object,
  give the object `"default": {}` as well.
- `setAppConfig` fails if something doesn't match, with an error such as
  `INVALID_CONFIG: minutes: must be at least 2`.
- Offtab doesn't check settings again after they're saved. If an update to your app changes what's
  allowed, `getAppConfig` can still give you old values.
- Offtab can't use every part of JSON Schema, such as `if` and `not`. **Manage apps** tells you when
  your schema has one of these.

## Secrets

Offtab saves secrets, such as access tokens, encrypted on the computer. In React, get these functions
from `useSecrets()`. In `mount(element, context)`, they're on `context`. They all return promises.

| Function                | What it does                                |
| ----------------------- | ------------------------------------------- |
| `setSecret(key, value)` | Saves some text, and replaces any old value |
| `hasSecret(key)`        | Says whether there's one with this key      |
| `deleteSecret(key)`     | Deletes it                                  |

In React, [`SettingsSecret`](#settings-page) does all this for you.

- Your page can't read a secret back. Apps' pages share one window, so another app's page could read
  it too. Use the secret in your [backend](backend-sdk.md), with `getSecret(key)`.
- The key that encrypts them is in the system's keychain. On Linux without a keyring, such as GNOME
  Keyring or KWallet, any program that can read the files can decrypt them. Offtab warns the user
  once.
- A secret can't be used on another computer. If Offtab can't decrypt one, reading it fails with
  `SECRET_UNAVAILABLE`, so ask the user to enter it again.
- Add `"secrets": true` to your [permissions](permissions.md).

## Websites and APIs

List the hosts your page calls in your [permissions](permissions.md):

```json
"permissions": { "network": ["api.open-meteo.com"] }
```

Then use Offtab's `fetch`. In React, get it from `useNetwork()`. In `mount(element, context)`, it's
`context.fetch`.

```jsx
import { useNetwork } from '@offtab/app-sdk';
import { useEffect, useState } from 'react';

const FORECAST =
  'https://api.open-meteo.com/v1/forecast?latitude=53.4&longitude=-3&current=temperature_2m';

const Weather = () => {
  const { fetch } = useNetwork();
  const [forecast, setForecast] = useState(null);

  useEffect(() => {
    const load = async () => {
      const response = await fetch(FORECAST);
      setForecast(await response.json());
    };
    void load();
  }, [fetch]);

  if (!forecast) return null;
  return <p>{forecast.current.temperature_2m}°C</p>;
};

export default Weather;
```

It works like the browser's `fetch`, with these differences:

- It only connects to the hosts you list, on any port. `example.com` doesn't include
  `api.example.com`. If a site redirects to a host you haven't listed, the call fails.
- The site doesn't need to allow your page with CORS.
- It doesn't send or save cookies.
- The answer arrives all at once, so you can't stream it. Use your [backend](backends.md) for that.
- If it can't connect, it fails with `NETWORK_ERROR`. An address that isn't http or https fails with
  `INVALID_URL`.

The browser's own `fetch` can't reach the internet from a page. Offtab blocks it for every app. Images,
styles and fonts from other sites are blocked too, so put those files in your app.

Don't put a password or token in your page, because other apps' pages could read it. Call sites that
need one from your backend.

## Components

These React components look like Offtab and follow its theme:

| Component    | What it's for                         | Props                                                                                 |
| ------------ | ------------------------------------- | ------------------------------------------------------------------------------------- |
| `PageHeader` | The title at the top of a page        | `title`, `children` (a short line), `actions` (buttons)                               |
| `Card`       | A panel on the page                   | Any `<div>` prop                                                                      |
| `Button`     | A button                              | `variant`: `"primary"`, `"secondary"` (default) or `"danger"`; any `<button>` prop    |
| `Input`      | A text field                          | Any `<input>` prop                                                                    |
| `Toggle`     | An on/off switch                      | `label`, `isOn`, `onChange(isOn)`, `disabled`                                         |
| `Badge`      | A word or two about something's state | `tone`: `"neutral"` (default), `"accent"`, `"ok"`, `"warn"` or `"danger"`; `children` |
| `EmptyState` | A list or page with nothing to show   | `title`, `children` (what to do next), `actions` (buttons)                            |

```jsx
import { Button, Card, Input, PageHeader, Toggle } from '@offtab/app-sdk';
import { useState } from 'react';

const Reminders = () => {
  const [isOn, setIsOn] = useState(true);

  return (
    <div style={{ padding: '8px 28px 28px' }}>
      <PageHeader title="Reminders" actions={<Button variant="primary">Add</Button>} />
      <Card style={{ marginTop: 20 }}>
        <label>
          Remind me about <Input placeholder="Bins" />
        </label>
        <Toggle label="Reminders" isOn={isOn} onChange={setIsOn} />
      </Card>
    </div>
  );
};

export default Reminders;
```

- `Toggle` doesn't show its `label`; screen readers read it out. Give an `Input` a `<label>` or an
  `aria-label`.
- The components need Offtab's copy of React, like the hooks.
- For the rest of your page, see [Style your app](styling.md).

## Settings page

Make a page of your own for your app's settings, and mark it in `app.json`:

```json
{ "route": "/settings", "label": "Settings", "entryPoint": "ui/settings.js", "settings": true }
```

Your app's page in **Manage apps** then has a link to it. The sidebar has one row for each app, and
doesn't list its pages. So add a button to your main page too:

```jsx
import { Button, PageHeader, useNavigate } from '@offtab/app-sdk';

const Header = () => {
  const navigate = useNavigate();
  return (
    <PageHeader
      title="Reminders"
      actions={<Button onClick={() => navigate('/settings')}>Settings</Button>}
    />
  );
};
```

Build your Settings page with these components:

| Component         | What it's for                            | Props                                                                                           |
| ----------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `SettingsSection` | A heading with settings under it         | `title`, `children`                                                                             |
| `SettingsCard`    | A panel with a line between each setting | `children`                                                                                      |
| `SettingsInput`   | Text or a number                         | `value`, `onChange(value)`, `type`, `placeholder`, `required`, `min`, `max`, `step`, `disabled` |
| `SettingsToggle`  | On or off                                | `isOn`, `onChange(isOn)`, `disabled`                                                            |
| `SettingsSelect`  | One choice from a list                   | `value`, `options` (a list of `{ value, label }`), `onChange(value)`, `disabled`                |
| `SettingsSecret`  | A password or token                      | `secretKey`, `onChange(isSaved)`                                                                |
| `SettingsRow`     | Anything else, such as a button          | `children` (the control), `htmlFor` (the control's `id`)                                        |

All but the first two also have a `label`, and a `description` you can leave out.

```jsx
import {
  Button,
  PageHeader,
  SettingsCard,
  SettingsInput,
  SettingsSecret,
  SettingsSection,
  useNavigate,
  useStorage,
} from '@offtab/app-sdk';
import { useEffect, useState } from 'react';

const SettingsPage = () => {
  const navigate = useNavigate();
  const { getAppConfig, setAppConfig } = useStorage();
  const [config, setConfig] = useState(null);

  useEffect(() => {
    getAppConfig().then(setConfig);
  }, [getAppConfig]);

  const change = async (changes) => {
    const changed = { ...config, ...changes };
    setConfig(changed);
    await setAppConfig(changed);
  };

  if (!config) return null;
  return (
    <div style={{ padding: '8px 28px 28px' }}>
      <PageHeader title="Settings" actions={<Button onClick={() => navigate('/')}>Back</Button>} />
      <SettingsSection title="GitHub">
        <SettingsCard>
          <SettingsSecret label="Token" secretKey="github-token" />
          <SettingsInput
            label="Check every"
            description="In minutes."
            type="number"
            min={2}
            value={String(config.minutes)}
            onChange={(minutes) => change({ minutes: Number(minutes) })}
          />
        </SettingsCard>
      </SettingsSection>
    </div>
  );
};

export default SettingsPage;
```

- `SettingsInput` calls `onChange` when the user presses Enter or leaves the field. If the text breaks a
  rule, such as `min`, it says so instead.
- `SettingsSecret` saves and deletes the [secret](#secrets) itself, and never shows it. Your backend
  reads it with `getSecret('github-token')`. `onChange` only says whether there's one now.
- The others don't save anything. Do that in `onChange`, as above.

The [Hello React example](../examples/hello-react) has a Settings page to copy from, and
[Merge Ready](../examples/merge-ready) has one with a token.

## When a call fails

The functions that return promises can fail at any time, such as when the user turns off a
[permission](permissions.md). Always handle the error:

```js
const sendGoal = async () => {
  try {
    await context.notify({ title: 'Goal', body: 'Everton 1-0' });
  } catch (error) {
    // The user can turn off notifications. Anything else is a mistake to fix.
    if (!error.message.startsWith('PERMISSION_DENIED')) throw error;
  }
};
```

- The message starts with a code, such as `PERMISSION_DENIED`. The
  [list of codes](backend-sdk.md#when-a-call-fails) is the same as for backends, and
  [`fetch`](#websites-and-apis) has two more.
- If your page can do without the call, carry on. The user knows they turned off notifications, so
  don't tell them again.
- If the user would lose something, such as a note that wasn't saved, tell them.
- What your page prints isn't in your app's log. Only what your backend prints is. To log a failed
  call, [make it from your backend](backend-sdk.md#when-a-call-fails).

## TypeScript

`Mount` gives your function's parameters their types:

```ts
import type { Mount } from '@offtab/app-sdk';

export const mount: Mount = (element, context) => {
  element.textContent = context.app.displayName;
};
```

| Type               | What it is                                                      |
| ------------------ | --------------------------------------------------------------- |
| `Mount`            | The function a page exports when it isn't a React component     |
| `AppContext`       | The `context` it gets                                           |
| `AppInfo`          | `context.app`, and what `useAppInfo()` gives                    |
| `Theme`            | `"dark"` or `"light"`                                           |
| `AppNotifications` | The notification functions, which `useNotifications()` gives    |
| `NotifyOptions`    | What `notify` takes: `title`, `body`, and a `link` or a `route` |
| `AppNotification`  | A notification your app has sent                                |
| `AppStorage`       | The settings and data functions, which `useStorage()` gives     |
| `AppConfig`        | Your app's settings. The values are `unknown`, so check them    |
| `AppSecrets`       | The secret functions, which `useSecrets()` gives                |
| `AppNetwork`       | `fetch`, which `useNetwork()` gives                             |
| `AppFont`          | A font for `loadFonts`: `family`, `src`, `weight` and `style`   |
| `SettingsOption`   | A choice in a `SettingsSelect`: `value` and `label`             |

Each component's props have a type too, such as `ButtonProps` for `Button`.

## SDK level

`SDK_LEVEL` is a number that goes up when Offtab adds something. It's 9 now. Check it before you use
something newer.

| Level | What it added                                               |
| ----- | ----------------------------------------------------------- |
| 1     | The hooks and `OfftabProvider`                              |
| 2     | The components                                              |
| 3     | `portalContainer`, `usePortalContainer()` and `loadFonts()` |
| 4     | `useNotifications()` and the notification functions         |
| 5     | `useStorage()`, and the settings and data functions         |
| 6     | `useSecrets()` and the secret functions                     |
| 7     | The settings components                                     |
| 8     | `useNetwork()` and `fetch`                                  |
| 9     | Text in badges, and `SettingsSecret`'s `onChange`           |
