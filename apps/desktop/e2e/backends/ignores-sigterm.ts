/** A program that has to be killed. */
process.on('SIGTERM', () => undefined);
setInterval(() => undefined, 1000);
process.stdout.write('ready');
