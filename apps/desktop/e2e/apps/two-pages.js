/** Two pages. `globalThis.mounted` counts how many are on screen. */
const show =
  (text) =>
  (element, { app, navigate }) => {
    globalThis.mounted = (globalThis.mounted ?? 0) + 1;
    const button = document.createElement('button');
    button.textContent = `${text} from ${app.displayName} ${app.version}`;
    button.addEventListener('click', () => {
      navigate('/more');
    });
    element.append(button);
    return () => {
      globalThis.mounted -= 1;
    };
  };

export const mount = show('Home');
export const showMore = show('More');
