# App SDK reference

`@offtab/app-sdk` connects a page to Offtab. Offtab provides it when your app runs, like
[React](react.md#leave-react-out-of-your-bundle), so mark it as external in your build.

It isn't on npm yet. You can import it, but your editor won't know its types.

## What you can use

| In React             | In `mount(element, context)`      | What it does                                               |
| -------------------- | --------------------------------- | ---------------------------------------------------------- |
| `useAppInfo()`       | `context.app`                     | The app's `name`, `displayName` and `version`              |
| `useTheme()`         | `context.getTheme()`              | `"dark"` or `"light"`                                      |
|                      | `context.onThemeChange(listener)` | Calls `listener(theme)`; returns a function that stops it  |
| `useNavigate()`      | `context.navigate(route)`         | Opens another of your pages, such as `/settings`           |
| `useNavBadge(count)` | `context.setNavBadge(count)`      | Shows a number beside your app in the sidebar; 0 clears it |

A badge stays after your page closes. It goes when your app is turned off or Offtab restarts.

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

## SDK level

`SDK_LEVEL` is a number that goes up when Offtab adds something. It's 1 now. Check it before you use
something newer.
