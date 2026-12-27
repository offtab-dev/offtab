import { createSource } from './source.js';

/**
 * Gives the source that's chosen in the app's settings. It reads them each time, so a change works
 * straight away. Choosing the demo again starts a new match.
 */
export const createSourcePicker = ({ getAppConfig }) => {
  let picked;

  return async () => {
    const { source: name } = await getAppConfig();
    if (picked?.name !== name) picked = { name, source: createSource(name) };
    return picked;
  };
};
