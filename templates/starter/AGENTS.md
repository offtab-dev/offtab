# Write an Offtab app

You are writing an app that runs inside Offtab, a desktop app. An Offtab app is a folder with an
`app.json`. It isn't a website: it has no address, no `index.html` and no hosting. This folder already
holds a small one that works.

## Before you write

- Work out the smallest app that does what the user asked. Build that first.
- Ask a question only if the answer changes what you build. Otherwise choose, and say what you chose.
- Read `app.json` and the files you'll change. Keep their style.

## Choose the parts

| The app needs to                                    | Use                                                                                         |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Show something                                      | A page                                                                                      |
| Let the user change how it works                    | A Settings page, with `getAppConfig` and `setAppConfig`                                     |
| Remember anything else                              | `getData` and `setData`                                                                     |
| Use a token or password                             | `SettingsSecret` on the Settings page, and `getSecret` in the backend. Pages can't read one |
| Call a public API, only while its page is open      | `fetch` from `useNetwork()`, with the host in `permissions.network`                         |
| Do something regularly, or while its page is closed | A backend with a timer                                                                      |
| Tell the user something                             | `notify`                                                                                    |
| Use files, run programs or stream an answer         | A backend                                                                                   |

If a page is enough, remove the backend. The `README.md` says how.

## Files

```text
app.json                 the app's name, pages, backend and permissions
src/ui/index.tsx         the main page; its default export is a React component
src/ui/settings.tsx      the Settings page, if there is one
src/ui/styles.tsx        <Styles />, which every page needs
src/ui/index.css         Tailwind with Offtab's theme
src/backend/index.ts     the backend
ui/  backend/            built by Offtab; never edit these
```

For each page you add, add a line to `pages` in `app.json`. Its `entryPoint` is the built file: Offtab makes
`ui/settings.js` from `src/ui/settings.tsx`.

Offtab builds the app when the user turns it on or chooses **Restart**. Never add a `build` script, a bundler,
a Tailwind plugin or a Tailwind config file. Files in `public/` are copied to `ui/`.

## Rules

### `app.json`

- `name` never changes once the app exists.
- `icon` is a [Lucide](https://lucide.dev/icons) name, such as `CloudRain`.
- `color` is one of `green`, `teal`, `sky`, `blue`, `purple`, `pink`, `red`, `brown`, `yellow` and
  `lime`. It colours the app's icon and its main buttons.
- Ask only for the permissions the app uses: `backend`, `notifications`, `storage`, `secrets`, and
  `network`, which is a list of exact hosts. `network` is only for pages. A backend can call anything.
- Settings need a JSON Schema in `setup.configSchema`, with a default for each one.
- Never add commands to `setup`, such as `onInstall`.

### Pages

- Import React from `react`, and Offtab's components and calls from `@offtab/app-sdk`. Offtab provides
  both when the app runs.
- Start with `<div className="flex flex-col gap-5 px-7 pt-2 pb-7">`, `<Styles />` and a `PageHeader`.
- Use the SDK's components first, then Tailwind classes with Offtab's colours: `text-muted`, `bg-panel`,
  `bg-hover`, `border-line`, `bg-accent` with `text-on-accent`, `text-accent-text`, `text-ok`, `text-warn`
  and `text-danger`. Tailwind's own colours, such as `bg-red-500`, don't exist. Check light and dark.
- The page is drawn inside Offtab's own page. Never style `body`, `html` or bare elements, and never
  change anything outside your component.
- The sidebar has one row for the app, and doesn't list its pages. Put a **Settings** button at the top
  right of the main page, and a **Back** button in the same place on the Settings page.
- Show something while loading, when there's nothing yet, and when a call fails. Say what to do next.
- Clear timers and listeners when the component unmounts.
- Make every control work with a keyboard, and give it a label.

### Backends

- Listen on `127.0.0.1` at the port in `PORT`. Answer `/health` as soon as you're ready.
- Refuse every other request that `isFromOfftab` doesn't accept. Pass it the whole body, before parsing.
- Call the backend from a page at `offtab://apps/{name}/api/{path}`. It gets the path from `/api/` on.
  While it starts, Offtab holds the request. If it isn't running, the answer is a 503 with a `message`.
- Offtab has no scheduler, so use a timer. Start each check after the last one ends.
- Nothing runs while Offtab is closed. Save what you've already told the user with `setData`, so you
  don't notify twice.
- Catch errors in each check, or one failure stops the backend. What you print goes in the app's log.

### When a call fails

Any call to Offtab can fail, such as when the user turns off a permission.

- Catch each `notify` on its own, so the rest of the work carries on.
- On a page, `error.message` starts with a code. Ignore `PERMISSION_DENIED` from `notify`; the user knows.
- In a backend, the code is `error.code`.

### Packages

- Use the SDK and plain code first. Add a package only when it saves real work, such as for charts.
- Choose well-known ones, with no install script and nothing to compile. Tell the user what each is for.
- List them in `dependencies` in `package.json`. Offtab installs those when it builds the app, but not
  `devDependencies`.
- If there's a `node_modules` folder that `npm install` made, run it again after you add one. Offtab leaves that
  folder alone.

### Never

- Put a token, password or key in a file, a log or `app.json`, or ask for one in the chat.
- Write outside the app's folder.
- Use `eval`, or load scripts, styles, fonts or images from the internet. Put them in the app.
- Invent an SDK call. If what you need isn't below, say so.
- Show made-up data as if it were real. Label sample data.

## A whole app

Rain check looks at the forecast every 15 minutes, and tells you once when rain is due.

```json title="app.json"
{
  "name": "rain-check",
  "version": "0.1.0",
  "displayName": "Rain check",
  "description": "Tells you when rain is due.",
  "color": "blue",
  "permissions": { "backend": true, "notifications": true, "storage": true },
  "ui": {
    "pages": [
      { "route": "/", "label": "Rain check", "icon": "CloudRain", "entryPoint": "ui/index.js" },
      {
        "route": "/settings",
        "label": "Settings",
        "entryPoint": "ui/settings.js",
        "settings": true
      }
    ]
  },
  "backend": { "entryPoint": "backend/index.js" },
  "setup": {
    "configSchema": {
      "type": "object",
      "properties": {
        "latitude": { "type": "number", "minimum": -90, "maximum": 90, "default": 51.5 },
        "longitude": { "type": "number", "minimum": -180, "maximum": 180, "default": -0.12 }
      }
    }
  }
}
```

The backend checks the forecast and answers the page:

```ts title="src/backend/index.ts"
import { createServer } from 'node:http';
import type { RequestListener } from 'node:http';
import { getAppConfig, getData, isFromOfftab, notify, setData } from 'offtab';

const CHECK_EVERY_MS = 15 * 60 * 1000;
const RAIN_IS_LIKELY = 50;

interface Forecast {
  readonly hourly: {
    readonly time: readonly string[];
    readonly precipitation_probability: readonly number[];
  };
}

/** What the page shows. `rainAt` is `null` when no rain is due. */
let latest: { readonly rainAt: string | null; readonly problem: string } | undefined;

const findRain = async (): Promise<string | null> => {
  const { latitude, longitude } = await getAppConfig();
  const url = new URL('https://api.open-meteo.com/v1/forecast?timezone=auto&forecast_hours=6');
  url.searchParams.set('hourly', 'precipitation_probability');
  url.searchParams.set('latitude', String(latitude));
  url.searchParams.set('longitude', String(longitude));
  const response = await fetch(url);
  if (!response.ok) throw new Error(`The forecast answered with an error (${response.status}).`);

  const { hourly } = (await response.json()) as Forecast;
  const index = hourly.precipitation_probability.findIndex((chance) => chance >= RAIN_IS_LIKELY);
  return hourly.time[index] ?? null;
};

const tellUser = async (rainAt: string) => {
  if ((await getData('toldAbout')) === rainAt) return;
  await setData('toldAbout', rainAt);
  try {
    await notify({ title: 'Rain is due', body: `Expect it from ${rainAt.slice(-5)}.` });
  } catch (error) {
    console.error('Could not send a notification:', error);
  }
};

const check = async () => {
  try {
    const rainAt = await findRain();
    latest = { rainAt, problem: '' };
    if (rainAt !== null) await tellUser(rainAt);
  } catch (error) {
    console.error('Could not check the forecast:', error);
    latest = { rainAt: null, problem: 'The forecast could not be loaded. Try again later.' };
  }
};

const checkForever = async () => {
  await check();
  setTimeout(checkForever, CHECK_EVERY_MS);
};

const answer: RequestListener = async (request, response) => {
  if (request.url === '/health') return void response.end('ok');
  if (!isFromOfftab(request)) return void response.writeHead(401).end();
  if (request.url !== '/api/rain') return void response.writeHead(404).end();
  // POST looks again now.
  if (request.method === 'POST' || !latest) await check();
  response.setHeader('Content-Type', 'application/json');
  response.end(JSON.stringify(latest));
};

createServer(answer).listen(Number(process.env.PORT), '127.0.0.1');
void checkForever();
```

The main page:

```tsx title="src/ui/index.tsx"
import { Button, Card, PageHeader, useAppInfo, useNavigate } from '@offtab/app-sdk';
import { useCallback, useEffect, useState } from 'react';
import { Styles } from './styles.tsx';

interface Rain {
  readonly rainAt: string | null;
  readonly problem: string;
}

const describe = ({ rainAt, problem }: Rain): string => {
  if (problem !== '') return problem;
  if (rainAt === null) return 'No rain is due in the next 6 hours.';
  return `Expect rain from ${rainAt.slice(-5)}.`;
};

const RainPage = () => {
  const { name, displayName } = useAppInfo();
  const navigate = useNavigate();
  const [text, setText] = useState('Loading…');

  const load = useCallback(
    async (method: 'GET' | 'POST') => {
      const response = await fetch(`offtab://apps/${name}/api/rain`, { method });
      const answer = await response.json();
      // If the backend isn't running, Offtab answers with a message.
      setText(response.ok ? describe(answer as Rain) : String(answer.message));
    },
    [name],
  );

  useEffect(() => {
    void load('GET');
  }, [load]);

  return (
    <div className="flex flex-col gap-5 px-7 pt-2 pb-7">
      <Styles />
      <PageHeader
        title={displayName}
        actions={<Button onClick={() => navigate('/settings')}>Settings</Button>}
      />
      <Card className="flex items-center justify-between gap-3">
        <p role="status">{text}</p>
        <Button variant="primary" onClick={() => void load('POST')}>
          Check now
        </Button>
      </Card>
    </div>
  );
};

export default RainPage;
```

The Settings page:

```tsx title="src/ui/settings.tsx"
import {
  Button,
  PageHeader,
  SettingsCard,
  SettingsInput,
  SettingsSection,
  useNavigate,
  useStorage,
} from '@offtab/app-sdk';
import { useEffect, useState } from 'react';
import { Styles } from './styles.tsx';

/** These match `configSchema` in `app.json`, which has the defaults. */
interface Settings {
  readonly latitude: number;
  readonly longitude: number;
}

const SettingsPage = () => {
  const navigate = useNavigate();
  const { getAppConfig, setAppConfig } = useStorage();
  const [settings, setSettings] = useState<Settings>();
  const [problem, setProblem] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        setSettings((await getAppConfig()) as unknown as Settings);
      } catch (error) {
        setProblem(String(error));
      }
    };
    void load();
  }, [getAppConfig]);

  const change = async (changes: Partial<Settings>) => {
    if (!settings) return;
    const changed = { ...settings, ...changes };
    try {
      await setAppConfig({ ...changed });
      setSettings(changed);
      setProblem('');
    } catch (error) {
      setProblem(String(error));
    }
  };

  return (
    <div className="flex max-w-190 flex-col gap-5 px-7 pt-2 pb-7">
      <Styles />
      <PageHeader title="Settings" actions={<Button onClick={() => navigate('/')}>Back</Button>} />
      {problem !== '' && (
        <p role="alert" className="text-danger">
          {problem}
        </p>
      )}
      {settings && (
        <SettingsSection title="Where you are">
          <SettingsCard>
            <SettingsInput
              label="Latitude"
              type="number"
              min={-90}
              max={90}
              step="any"
              value={String(settings.latitude)}
              onChange={(latitude) => void change({ latitude: Number(latitude) })}
            />
            <SettingsInput
              label="Longitude"
              type="number"
              min={-180}
              max={180}
              step="any"
              value={String(settings.longitude)}
              onChange={(longitude) => void change({ longitude: Number(longitude) })}
            />
          </SettingsCard>
        </SettingsSection>
      )}
    </div>
  );
};

export default SettingsPage;
```

## What the SDK has

This is all of it. After `npm install`, the types are in
`node_modules/@offtab/app-sdk/dist` and `node_modules/offtab/dist`.

### On a page, from `@offtab/app-sdk`

| Hook                   | What it gives                                                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------------------------------- |
| `useAppInfo()`         | `name`, `displayName` and `version`                                                                           |
| `useTheme()`           | `"dark"` or `"light"`                                                                                         |
| `useNavigate()`        | A function that opens another of the app's pages, by its `route`                                              |
| `useNavBadge(badge)`   | Shows a number or a short word beside the app in the sidebar; 0 clears it                                     |
| `useNotifications()`   | `notify({ title, body, link, route })`, `listNotifications()`, `ackNotifications(ids)`, `onNotification(fn)`  |
| `useStorage()`         | `getAppConfig()`, `setAppConfig(config)`, `getData(key)`, `setData(key, value)`, `deleteData(key)`            |
| `useSecrets()`         | `hasSecret(key)`, `setSecret(key, value)`, `deleteSecret(key)`                                                |
| `useNetwork()`         | `fetch(url, options)`, for hosts in `permissions.network`. The browser's own `fetch` can't reach the internet |
| `usePortalContainer()` | Where to put menus and dialogs that a library adds outside the page                                           |

| Component         | Props                                                                                         |
| ----------------- | --------------------------------------------------------------------------------------------- |
| `PageHeader`      | `title`, `children` (a short line), `actions` (buttons)                                       |
| `Card`            | Any `<div>` prop                                                                              |
| `Button`          | `variant`: `"primary"`, `"secondary"` or `"danger"`; any `<button>` prop                      |
| `Input`           | Any `<input>` prop                                                                            |
| `Toggle`          | `label`, `isOn`, `onChange(isOn)`, `disabled`                                                 |
| `Badge`           | `tone`: `"neutral"`, `"accent"`, `"ok"`, `"warn"` or `"danger"`; `children`                   |
| `EmptyState`      | `title`, `children` (what to do next), `actions`                                              |
| `SettingsSection` | `title`, `children`                                                                           |
| `SettingsCard`    | `children`                                                                                    |
| `SettingsInput`   | `label`, `description`, `value` (text), `onChange(value)`, and `<input>` props such as `type` |
| `SettingsToggle`  | `label`, `description`, `isOn`, `onChange(isOn)`                                              |
| `SettingsSelect`  | `label`, `description`, `value`, `options` (a list of `{ value, label }`), `onChange(value)`  |
| `SettingsSecret`  | `label`, `description`, `secretKey`, `onChange(isSaved)`. It saves the secret itself          |
| `SettingsRow`     | `label`, `description`, `children` (any other control), `htmlFor`                             |

### In a backend, from `offtab`

`isFromOfftab(request, body)`, `notify({ title, body, link, route })`, `listNotifications()`,
`ackNotifications(ids)`, `setBadge(badge)`, `getAppConfig()`, `setAppConfig(config)`, `getData(key)`,
`setData(key, value)`, `deleteData(key)`, `getSecret(key)`, `setSecret(key, value)`, `deleteSecret(key)`,
`getDataDir()` (a folder for the app's own files) and `getOfftabInfo()`.

All but `isFromOfftab` and `getDataDir` return promises. `listNotifications` and `setBadge` need no
permission. Settings and data are the same ones the pages use.

## Python

Write TypeScript unless the user asks for Python, or the app needs a Python library.

- Put the backend in `main.py`, set `backend.entryPoint` to `main.py`, and remove the TypeScript one as the
  `README.md` says.
- Use Python 3.10 features at most. Pin versions in `requirements.txt`, and Offtab installs them.
- `import offtab` has the same calls in snake case, such as `offtab.set_badge(3)`. The check is
  `offtab.is_from_offtab(method, path, headers, body)`.

## Before you say it's done

1. Run `npm install` if there's no `node_modules/typescript` folder. Then run `npm run typecheck`, and fix every error.
   If this computer has no npm, skip this step and tell the user the types weren't checked.
2. You can't open Offtab, so ask the user to. The first time, they turn the app on in **Manage apps**. After
   that, they choose **Restart** in the title bar, and **Review permissions** if you added any.
3. If the build or anything else fails, read the app's log: `~/.offtab/logs/apps/{name}.log`.
4. Tell the user what the app does, what they must set up, and anything you couldn't check. Keep it
   short, and don't describe the code unless they ask.
