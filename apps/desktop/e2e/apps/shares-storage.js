/** Lets the test make the SDK's storage calls. */
export const mount = (element, context) => {
  globalThis.testStorage = context;
  element.textContent = 'Ready';
};
