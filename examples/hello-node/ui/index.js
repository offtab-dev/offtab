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

/** Offtab calls this when the page opens, and calls what it returns when the page closes. */
export const mount = (element, { app }) => {
  const title = createText('h1', 'hello-title');
  const button = createText('button', 'hello-button');
  const total = createText('p', 'hello-muted');

  /** GET asks for the count. POST adds one first. */
  const callBackend = async (method) => {
    const response = await fetch(`offtab://apps/${app.name}/api/hellos`, { method });
    const answer = await response.json();
    // Offtab sends a message when the backend isn't running.
    total.textContent = response.ok ? `Hellos so far: ${answer.count}` : answer.message;
  };

  title.textContent = app.displayName;
  button.type = 'button';
  button.textContent = 'Say hello';
  button.addEventListener('click', () => void callBackend('POST'));
  element.classList.add('hello-page');
  element.append(title, button, total);
  void callBackend('GET');

  return addStyles();
};
