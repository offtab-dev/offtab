# Make your first app

An Offtab app is a folder with an `app.json` file. This one shows a page with a button. You need no
build tools.

Offtab has no installer yet, so [run it from the source](../README.md#develop) first.

## 1. Make the folder

Offtab asks for an apps folder the first time it starts. The usual one is `~/offtab-apps`. Make a
folder called `counter` in it, with a `ui` folder inside:

```text
offtab-apps/
  counter/
    app.json
    ui/
      index.js
```

## 2. Describe the app

Put this in `app.json`:

```json
{
  "name": "counter",
  "version": "1.0.0",
  "displayName": "Counter",
  "description": "Counts clicks.",
  "color": "pink",
  "ui": {
    "entry": "ui/index.js",
    "pages": [{ "route": "/", "label": "Counter", "icon": "Plus" }]
  }
}
```

The icon is a name from [Lucide](https://lucide.dev/icons). It's shown on a square of the app's
colour, which its main buttons can use too. The [`app.json` reference](app-json.md) lists the colours, and every other field.

## 3. Add the page

Put this in `ui/index.js`:

```js
export const mount = (element, { app }) => {
  let count = 0;
  const button = document.createElement('button');
  button.style.padding = '24px 28px';

  const show = () => {
    button.textContent = `${app.displayName}: ${count}`;
  };
  button.addEventListener('click', () => {
    count += 1;
    show();
  });

  show();
  element.append(button);
};
```

Offtab calls `mount` when the page opens. It gives you two things:

- **`element`:** an empty element to put your page in. Offtab removes it when the page closes.
- **`context`:** your app's details, the theme and more. The [SDK reference](app-sdk.md) lists it
  all.

If your page starts a timer, or listens to `window`, return a function that stops it. Offtab calls
that function when the page closes.

## 4. Turn it on

1. Open **Manage apps**. Counter appears within a couple of seconds.
2. Turn on its switch, check the review and choose **Turn on**.
3. Choose **Counter** in the sidebar.

## Change it

After an edit, choose **Restart** (the round arrow) in the title bar. It starts your page again with the
latest files, and your [backend](backends.md) too if you have one. The same button is on your app's page
in **Manage apps**.

Edits to `app.json` show up by themselves.

## If it doesn't work

- **The switch is off and can't be turned on:** choose the app's tile to see what's wrong with
  `app.json`.
- **The page says "Counter stopped working":** the card shows the error. Fix it, then choose
  **Try again**.

## Next

- Look at the examples: [plain JavaScript](../examples/hello-vanilla),
  [React](../examples/hello-react), and backends in [Node](../examples/hello-node) and
  [Python](../examples/hello-python). [Matchday](../examples/matchday) puts it all together, and
  [Merge Ready](../examples/merge-ready) uses a secret token.
  [Focus Timer](../examples/focus-timer) and [Corkboard](../examples/corkboard) have their own look.
- [Use React](react.md) for bigger pages.
- Use the theme, open other pages and show a badge with the [SDK](app-sdk.md).
- [Handle errors](app-sdk.md#when-a-call-fails), such as when the user turns off a permission.
- [Style your app](styling.md) to match Offtab.
- [Add a backend](backends.md) to run code while the page is closed.
- Keep your code somewhere else and put a symlink to it in the apps folder.
