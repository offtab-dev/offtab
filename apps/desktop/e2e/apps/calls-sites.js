/** Lets the test make the SDK's network calls. */
export const mount = (element, context) => {
  globalThis.testNetwork = context;
  element.textContent = 'Ready';
};
