# Style your app

Your page is drawn inside Offtab's own page, so it starts with Offtab's font, text size and colours.
There are three ways to match the rest:

- **[Components](app-sdk.md#components)** from the SDK, for React. They need no CSS of your own.
- **[Tailwind](#use-tailwind)** with Offtab's theme.
- **[CSS variables](#css-variables)** in any CSS.

All three follow the light and dark themes by themselves.

## Use Tailwind

This builds on the [Vite setup for React](react.md#build-with-vite). Install Tailwind 4 and the
[SDK](app-sdk.md#install-it):

```sh
npm install --save-dev tailwindcss @tailwindcss/vite
```

Put this in `src/index.css`, in place of `@import 'tailwindcss'`:

```css
@import '@offtab/app-sdk/tailwind.css';
@source not '../ui';
```

The second line stops Tailwind reading your built files. Without it, `vite build --watch` never stops
building.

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

Then import the CSS and load the built file from your page:

```jsx
import './index.css';

const STYLES = new URL(/* @vite-ignore */ 'index.css', import.meta.url).href;

const Page = () => (
  <div className="px-7 py-6">
    <link rel="stylesheet" href={STYLES} precedence="default" />
    <p className="text-muted">Hello</p>
  </div>
);

export default Page;
```

React waits for the stylesheet before it shows the page.

### What's different

- **Colours are Offtab's.** Use the names [below](#css-variables), such as `bg-panel` or
  `text-accent-text`. Tailwind's own, such as `bg-red-500`, don't exist.
- **Sizes are Offtab's.** `rounded-sm`, `rounded-md` and `rounded-lg` match its corners, `h-row` is
  the height of a row, and `font-mono` is its code font.
- **Classes stay in your app.** They reach your page, and menus or dialogs you add to the body. They
  can't change Offtab's sidebar or title bar.

To add a colour, put it after those lines. You can then use `bg-brand` and `text-brand`:

```css
@theme {
  --color-brand: #7c3aed;
}
```

## CSS variables

Use these in any CSS, such as `color: var(--offtab-color-muted)`. With Tailwind, a colour's class
uses the last part of its name: `--offtab-color-muted` is `text-muted`.

| Variable                                   | What it's for                                  |
| ------------------------------------------ | ---------------------------------------------- |
| `--offtab-color-bg`                        | The page                                       |
| `--offtab-color-sidebar`                   | The sidebar                                    |
| `--offtab-color-panel`                     | Cards, menus and dialogs                       |
| `--offtab-color-hover`                     | Something under the pointer                    |
| `--offtab-color-line`                      | Borders                                        |
| `--offtab-color-text`                      | Text                                           |
| `--offtab-color-muted`                     | Less important text                            |
| `--offtab-color-accent`                    | Main buttons and switches                      |
| `--offtab-color-on-accent`                 | Text on `accent`                               |
| `--offtab-color-accent-text`               | Text in the accent colour                      |
| `--offtab-color-accent-bg`                 | A soft background for `accent-text`            |
| `--offtab-color-knob`                      | The moving part of a switch                    |
| `--offtab-color-ok`, `-warn`, `-danger`    | Text about something's state                   |
| `--offtab-color-shade`                     | Shadows, and the layer behind a dialog         |
| `--offtab-font-sans`, `--offtab-font-mono` | Fonts for text and code                        |
| `--offtab-text-base`                       | The usual text size                            |
| `--offtab-line-height`                     | The usual line height                          |
| `--offtab-spacing`                         | One step of space; use multiples of it         |
| `--offtab-row-height`                      | A row in a list                                |
| `--offtab-radius-sm`, `-md`, `-lg`         | Rounded corners                                |
| `--offtab-duration`                        | Transitions; 0 when the user wants less motion |

## Your own CSS

Offtab doesn't keep CSS you write yourself to your page. A rule for `button` changes Offtab's buttons
too, and stays until Offtab's window reloads. Start your selectors with a class of your own, such as
`.my-app button`.
