/** Adds the page's stylesheet. Returns a function that removes it. */
const addStyles = () => {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('index.css', import.meta.url).href;
  document.head.append(link);
  return () => {
    link.remove();
  };
};

const createText = (tag, className) => {
  const element = document.createElement(tag);
  element.className = className;
  return element;
};

/** Sends a notification, or does nothing if the user has turned them off. */
const notify = async (context, count) => {
  try {
    await context.notify({ title: 'Hello', body: `Hellos so far: ${count}` });
  } catch (error) {
    // Anything else is a mistake to fix.
    if (!error.message.startsWith('PERMISSION_DENIED')) throw error;
  }
};

/** Offtab calls this when the page opens, and calls what it returns when the page closes. */
export const mount = (element, context) => {
  const removeStyles = addStyles();
  const title = createText('h1', 'hello-title');
  const theme = createText('p', 'hello-muted');
  const button = createText('button', 'hello-button');
  const notifyButton = createText('button', 'hello-button');
  const total = createText('p', 'hello-muted');
  let count = 0;

  const showTheme = () => {
    theme.textContent = `Offtab is using its ${context.getTheme()} theme.`;
  };
  const showCount = () => {
    total.textContent = `Hellos so far: ${count}`;
    context.setNavBadge(count);
  };

  title.textContent = context.app.displayName;
  button.type = 'button';
  button.textContent = 'Say hello';
  button.addEventListener('click', () => {
    count += 1;
    showCount();
  });
  notifyButton.type = 'button';
  notifyButton.textContent = 'Notify me';
  notifyButton.addEventListener('click', () => void notify(context, count));
  showTheme();
  showCount();
  element.classList.add('hello-page');
  element.append(title, theme, button, notifyButton, total);

  const stopThemeUpdates = context.onThemeChange(showTheme);
  return () => {
    stopThemeUpdates();
    removeStyles();
  };
};
