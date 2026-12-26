import { registerHooks } from 'node:module';

/** Loaded before a backend, so `import` and `require` find `offtab` with nothing installed. */
const url = new URL('./offtab.mts', import.meta.url).href;

registerHooks({
  resolve: (specifier, context, nextResolve) =>
    specifier === 'offtab' ? { url, shortCircuit: true } : nextResolve(specifier, context),
});
