# Style your app

Your page is drawn inside Offtab's own page, so it starts with Offtab's font, text size and colours.
There are three ways to match the rest:

- **[Components](app-sdk.md#components)** from the SDK, for React. They need no CSS of your own.
- **[Tailwind](#use-tailwind)** with Offtab's theme.
- **[CSS variables](#css-variables)** in any CSS.

All three follow the light and dark themes by themselves.

Or [give your app its own look](#give-your-app-its-own-look), apart from Offtab's.

## Use Tailwind

[Offtab builds it](react.md#how-offtab-builds-your-app), so there's nothing to install. Put this in
`src/ui/index.css`, in place of `@import 'tailwindcss'`:

```css
@import '@offtab/app-sdk/tailwind.css';
```

Then import the CSS and load the built file from your page:

```jsx
import './index.css';

const STYLES = new URL('index.css', import.meta.url).href;

const Page = () => (
  <div className="px-7 pt-2 pb-7">
    <link rel="stylesheet" href={STYLES} precedence="default" />
    <p className="text-muted">Hello</p>
  </div>
);

export default Page;
```

React waits for the stylesheet before it shows the page.

Offtab finds classes in the files that your pages import. For classes in a package, name it with
`@source '../../node_modules/the-package';`.

### What's different

- **Colours are Offtab's.** Use the names [below](#css-variables), such as `bg-panel` or
  `text-accent-text`. Tailwind's own, such as `bg-red-500`, don't exist.
- **Sizes are Offtab's.** `rounded-sm`, `rounded-md` and `rounded-lg` match its corners, `h-row` is
  the height of a row, and `font-mono` is its code font.
- **Classes stay in your app.** They reach your page, and menus or dialogs you add to the body. They
  can't change Offtab's sidebar or title bar.

To add a colour, put it after the `@import`. You can then use `bg-brand` and `text-brand`:

```css
@theme {
  --color-brand: #7c3aed;
}
```

### Tailwind with your own Vite build

This adds to the [Vite setup for React](react.md#build-with-vite). Install Tailwind 4 and the
[SDK](app-sdk.md#install-it):

```sh
npm install --save-dev tailwindcss @tailwindcss/vite @offtab/app-sdk
```

After the `@import` in your CSS, stop Tailwind reading your built files. Without this,
`vite build --watch` never stops building:

```css
@source not '../ui';
```

In `vite.config.mjs`, add the plugin and name the CSS file:

```js
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    lib: { cssFileName: 'index' /* and the rest, as before */ },
  },
});
```

Vite warns about `new URL('index.css', import.meta.url)`. To stop that, put `/* @vite-ignore */` before
`'index.css'`.

## CSS variables

Use these in any CSS, such as `color: var(--offtab-color-muted)`. With Tailwind, a colour's class
uses the last part of its name: `--offtab-color-muted` is `text-muted`.

| Variable                                    | What it's for                                   |
| ------------------------------------------- | ----------------------------------------------- |
| `--offtab-color-bg`                         | The page                                        |
| `--offtab-color-sidebar`                    | The sidebar                                     |
| `--offtab-color-panel`                      | Cards, menus and dialogs                        |
| `--offtab-color-hover`                      | Something under the pointer, or selected        |
| `--offtab-color-control`                    | Buttons and fields                              |
| `--offtab-color-control-hover`              | A button under the pointer                      |
| `--offtab-color-line`                       | Lines between rows                              |
| `--offtab-color-text`                       | Text                                            |
| `--offtab-color-muted`                      | Less important text                             |
| `--offtab-color-accent`                     | Main buttons and switches, in your app's colour |
| `--offtab-color-on-accent`                  | Text on `accent`                                |
| `--offtab-color-accent-text`                | Text in the accent colour                       |
| `--offtab-color-accent-bg`                  | A soft background for `accent-text`             |
| `--offtab-color-knob`                       | The moving part of a switch                     |
| `--offtab-color-ok`, `-warn`, `-danger`     | Text about something's state                    |
| `--offtab-color-shade`                      | The layer behind a dialog                       |
| `--offtab-font-sans`, `--offtab-font-mono`  | Fonts for text and code                         |
| `--offtab-text-base`, `--offtab-text-small` | The usual text size, and a smaller one          |
| `--offtab-line-height`                      | The usual line height                           |
| `--offtab-spacing`                          | One step of space; use multiples of it          |
| `--offtab-row-height`                       | A row in a list                                 |
| `--offtab-radius-sm`, `-md`, `-lg`          | Rounded corners                                 |
| `--offtab-duration`                         | Transitions; 0 when the user wants less motion  |

On a panel, `control` changes so that buttons still stand out. `Card` and Tailwind's `bg-panel` do this
for what's inside them. In your own CSS, set `--offtab-color-control: var(--offtab-color-hover)` on the
panel.

### Your app's colour

On your pages, the `accent` colours are the [`color`](app-json.md) in your `app.json`. Without one,
they're Offtab's orange. The rest of Offtab stays orange.

- **Use `accent` for fills**, with `on-accent` for the text on it.
- **Use `accent-text` for text, links and thin lines.** Yellow, lime and sky are hard to see as lines on
  a light page.
- **Red can look like "delete"**, and green like "success". Say what a button does in its text.
- **Put menus and dialogs in `usePortalContainer()`.** What you add to `document.body` stays orange.

You can use any other colour too, in your own CSS or as a [Tailwind colour](#whats-different).

## Your own CSS

Offtab doesn't keep CSS you write yourself to your page. A rule for `button` changes Offtab's buttons
too, and stays until Offtab's window reloads. Start your selectors with a class of your own, such as
`.my-app button`, or isolate your app.

## Give your app its own look

An isolated app starts with no styles from Offtab, and its CSS can't change anything outside it. Turn
it on in `app.json`, and list your stylesheets there:

```json
"ui": {
  "entry": "ui/index.js",
  "pages": [{ "route": "/", "label": "Notes" }],
  "isolation": "shadow",
  "styles": ["ui/index.css"]
}
```

Two examples do this, each with its own font: [Focus Timer](../examples/focus-timer) in plain
JavaScript, and [Corkboard](../examples/corkboard) with React and Tailwind.

Offtab loads the stylesheets before it shows the page, so don't add a `<link>`. Your page fills the
whole area under the title bar.

Your page is in a [shadow root](https://developer.mozilla.org/docs/Web/API/Web_components/Using_shadow_DOM),
which changes a few things:

- **`html`, `body` and `:root`** match nothing. Use `:host` for the page itself.
- **[CSS variables](#css-variables)** still work, if you want some of Offtab's colours.
- **`document.querySelector`** doesn't find your elements. Search from the `element` that `mount()`
  gets, or use a React ref.

### Menus and dialogs

Libraries often put these in the page's body, where your styles don't reach. Put them in the portal
container instead. With Radix:

```jsx
<DropdownMenu.Portal container={usePortalContainer()}>
```

Without React, use `context.portalContainer`.

### Fonts

`@font-face` does nothing in an isolated app. Load fonts with the SDK, then use them in your CSS as
usual:

```js
import { loadFonts } from '@offtab/app-sdk';

await loadFonts([
  {
    family: 'My Notes Font',
    src: new URL('fonts/notes.woff2', import.meta.url).href,
    weight: '400',
  },
]);
```

- `weight` and `style` are optional. For a variable font, give a range, such as `'100 900'`.
- Other apps can see the font too, so give it a name of its own.
- Put the file in `public/fonts/`. Offtab copies it to `ui/fonts/` when it builds your app, and so does
  Vite.

### Tailwind in an isolated app

Use Tailwind itself, with your own theme, not the SDK's `tailwind.css`:

```css
@import 'tailwindcss';

@theme {
  --color-paper: #ffe680;
}
```

Every class works except `dark:`, which doesn't follow Offtab's theme. Use `useTheme()` or
`context.getTheme()` instead.

The SDK's components have no styles in an isolated app. To use them, add these lines after the first
one. They also replace Tailwind's colours with Offtab's:

```css
@import '@offtab/app-sdk/tailwind-theme.css';
@source '../../node_modules/@offtab/app-sdk';
```
