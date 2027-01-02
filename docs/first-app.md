# Make your first app

First, [install Offtab](install.md).

## The quick way

1. Open **Manage apps** and choose **Add app**.
2. Type a name, then choose **Create**. Offtab makes a small app that works, with a page and a backend.
3. Build it with an AI tool: choose **Copy prompt**, open the app's folder in the tool, and paste. Say what
   you want in place of `[describe your app]`. Or [edit the files yourself](react.md#start-from-the-template).
4. Turn the app on in **Manage apps**. After each edit, choose **Restart** in the title bar.

Stuck for ideas? In **Add app**, choose **Try an example**. Offtab copies a finished app into your apps
folder, for you to use, read and change.

## Learn how an app works

The rest of this page makes an app by hand, to show what each part does. You'll make **Stretch**, which
reminds you to stand up, even while its page is closed. It has three files and needs no build tools. Each
part gives you something that works.

## 1. Add a page

An app is a folder with an `app.json` file. Offtab asks for an apps folder the first time it starts.
The usual one is `~/offtab-apps`. Make a folder called `stretch` in it, with a `ui` folder inside:

```text
offtab-apps/
  stretch/
    app.json
    ui/
      index.js
```

Put this in `app.json`. It says what the app is called and which file has its page:

```json title="app.json"
{
  "name": "stretch",
  "version": "1.0.0",
  "displayName": "Stretch",
  "description": "Reminds you to stand up.",
  "color": "teal",
  "ui": {
    "entry": "ui/index.js",
    "pages": [{ "route": "/", "label": "Stretch", "icon": "PersonStanding" }]
  }
}
```

Put this in `ui/index.js`:

```js title="ui/index.js"
export const mount = (element) => {
  let isOn = false;

  const button = document.createElement('button');
  button.style.margin = '8px 28px';
  button.style.padding = '8px 16px';
  button.style.borderRadius = 'var(--offtab-radius-md)';
  button.style.background = 'var(--offtab-color-accent)';
  button.style.color = 'var(--offtab-color-on-accent)';

  const show = () => {
    button.textContent = isOn ? 'Stop' : 'Start';
  };
  button.addEventListener('click', () => {
    isOn = !isOn;
    show();
  });

  show();
  element.append(button);
};
```

Offtab calls `mount` when the page opens, and gives it an empty `element` to put the page in. The
`--offtab-color-accent` colour is the `color` from your `app.json`.

Now turn it on:

1. Open **Manage apps**. Stretch appears within a couple of seconds.
2. Turn on its switch, check the review and choose **Turn on**.
3. Choose **Stretch** in the sidebar.

**You should see** a teal **Start** button. Choose it, and it changes to **Stop**. Go to another page
and back, and it says **Start** again, because a page forgets everything when it closes.

## 2. Add a backend

A backend is a program that Offtab runs while your app is on, even when its page is closed. This one
remembers whether the reminders are on.

Make a file called `server.js`, next to `app.json`:

```js title="server.js"
import { createServer } from 'node:http';
import { isFromOfftab } from 'offtab';

let isOn = false;

const server = createServer((request, response) => {
  if (request.url === '/health') return response.end('ok');
  if (!isFromOfftab(request)) return response.writeHead(401).end();

  if (request.method === 'POST') isOn = !isOn;
  response.end(JSON.stringify({ isOn }));
});
server.listen(Number(process.env.PORT), '127.0.0.1');
```

Offtab chooses the port, and asks `/health` to see if the backend is ready. `isFromOfftab` refuses
[requests from other programs](backends.md#check-that-requests-come-from-offtab). There's nothing to
install.

The page now asks the backend. Replace everything in `ui/index.js` with this:

```js title="ui/index.js"
const BACKEND = 'offtab://apps/stretch/api/reminders';

export const mount = (element) => {
  const button = document.createElement('button');
  button.textContent = 'Start';
  button.style.margin = '8px 28px';
  button.style.padding = '8px 16px';
  button.style.borderRadius = 'var(--offtab-radius-md)';
  button.style.background = 'var(--offtab-color-accent)';
  button.style.color = 'var(--offtab-color-on-accent)';

  const problem = document.createElement('p');
  problem.style.margin = '8px 28px';

  // GET asks if the reminders are on. POST switches them on or off.
  const askBackend = async (method) => {
    const response = await fetch(BACKEND, { method });
    const answer = await response.json();
    problem.textContent = response.ok ? '' : answer.message;
    if (response.ok) button.textContent = answer.isOn ? 'Stop' : 'Start';
  };

  button.addEventListener('click', () => askBackend('POST'));
  element.append(button, problem);
  askBackend('GET');
};
```

Last, replace everything in `app.json`. It now has a `backend`, and asks for the two permissions that
Stretch needs:

```json title="app.json"
{
  "name": "stretch",
  "version": "1.0.0",
  "displayName": "Stretch",
  "description": "Reminds you to stand up.",
  "color": "teal",
  "ui": {
    "entry": "ui/index.js",
    "pages": [{ "route": "/", "label": "Stretch", "icon": "PersonStanding" }]
  },
  "backend": { "entryPoint": "server.js" },
  "permissions": { "backend": true, "notifications": true }
}
```

An app can't give itself new permissions, so Offtab asks you first:

1. Open **Manage apps** and choose **Stretch**.
2. Choose **Review permissions**, then **Approve**. The backend starts.
3. Choose **Restart**, so that Offtab loads your new page.
4. Choose **Stretch** in the sidebar.

**You should see** a **Start** button. Choose it, go to another page and come back. It still says
**Stop**, because the backend remembers.

## 3. Send a reminder

Replace everything in `server.js` with this. It adds a timer and a notification:

```js title="server.js"
import { createServer } from 'node:http';
import { isFromOfftab, notify } from 'offtab';

const MINUTES = 1;

/** Only set while the reminders are on. */
let timer;

const remind = async () => {
  try {
    await notify({ title: 'Time to stretch', body: 'Stand up for a minute.' });
  } catch (error) {
    console.error(`Couldn't send the reminder: ${error.message}`);
  }
};

const switchReminders = () => {
  if (timer) {
    clearInterval(timer);
    timer = undefined;
    return;
  }
  timer = setInterval(remind, MINUTES * 60 * 1000);
};

const server = createServer((request, response) => {
  if (request.url === '/health') return response.end('ok');
  if (!isFromOfftab(request)) return response.writeHead(401).end();

  if (request.method === 'POST') switchReminders();
  response.end(JSON.stringify({ isOn: timer !== undefined }));
});
server.listen(Number(process.env.PORT), '127.0.0.1');
```

`notify` fails if the user turns off notifications for your app. Catching the error keeps the backend
running, and what you print goes in the app's log.

Choose **Restart** (the round arrow) in the title bar, then **Start**. Go to another page and wait a
minute.

**You should see** a notification that says "Time to stretch". It's also under **Notifications** in the
sidebar.

## Change it

A reminder every minute is too many. Change `MINUTES` to `45` in `server.js`, and save it.

After an edit, choose **Restart** in the title bar. It starts your page and your backend again with the
latest files. The same button is on your app's page in **Manage apps**. If your app is in TypeScript or
JSX, Offtab [builds it](react.md#how-offtab-builds-your-app) first. Edits to `app.json` show up by
themselves.

Stretch is off after a restart, so choose **Start** again. The same happens when you quit Offtab. To
remember it for good, [save it](app-sdk.md#settings-and-data).

## If it doesn't work

First, look at the app's log. Open **Manage apps** and choose your app.

- **The switch is off and can't be turned on:** something is wrong with `app.json`. The app's page in
  **Manage apps** says what.
- **The page says "Stretch stopped working":** the card shows the error. Fix it, then choose
  **Try again**.
- **The page says the backend isn't running:** the log says why. Fix it, then choose **Restart**.
- **No notification comes:** check that **Send you notifications** is on, on the app's page in
  **Manage apps**. Then check that **Do not disturb** is off, in Offtab and on your computer.

## Next

- Read the small examples: [plain JavaScript](../examples/hello-vanilla),
  [React](../examples/hello-react), and backends in [Node](../examples/hello-node) and
  [Python](../examples/hello-python).
- Add a bigger one with **Try an example**. [Umbrella](../examples/umbrella) calls a free API and sends
  alerts, [Sports News](../examples/sports-news) uses TypeScript and an npm package, and
  [Merge Ready](../examples/merge-ready) uses a secret token. [Focus Timer](../examples/focus-timer) and
  [Corkboard](../examples/corkboard) have their own look.
- See every field of `app.json`, with its colours and icons, in the [reference](app-json.md).
- [Use TypeScript and React](react.md#start-from-the-template) for bigger apps. **Add app** makes one to
  start from.
- Use the theme, open other pages and show a badge with the [SDK](app-sdk.md).
- [Handle errors](app-sdk.md#when-a-call-fails), such as when the user turns off a permission.
- [Style your app](styling.md) to match Offtab.
- Read more about [backends](backends.md).
- Keep your code somewhere else and put a symlink to it in the apps folder.
