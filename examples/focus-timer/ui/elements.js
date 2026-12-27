/** Creates an element with these DOM properties, such as `className` and `ariaLabel`. */
export const createElement = (tag, properties = {}, ...children) => {
  const element = Object.assign(document.createElement(tag), properties);
  element.append(...children);
  return element;
};

export const createButton = (properties, onClick) => {
  const button = createElement('button', { type: 'button', ...properties });
  button.addEventListener('click', onClick);
  return button;
};
