export const mount = (element, { app }) => {
  const heading = document.createElement('h1');
  heading.textContent = app.displayName;
  element.append(heading);
};
