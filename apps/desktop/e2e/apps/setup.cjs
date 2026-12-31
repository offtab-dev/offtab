/* eslint-disable no-console -- A setup hook's output goes to the app's log. */
const [, , step] = process.argv;
// Offtab's `node` command loads this first.
const usesOfftabNode = process.execArgv.some((argument) => argument.endsWith('/register.mts'));
console.log(`${step} ${String(usesOfftabNode)}`);
