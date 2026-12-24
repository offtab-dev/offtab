/* eslint-disable no-console -- A setup hook's output goes to the app's log. */
const [, , step] = process.argv;
console.log(`${step} ${String('electron' in process.versions)}`);
