// Describes the Node that runs it, as one line of JSON. Offtab passes it in on stdin. Old versions
// run it too, so it has no types and no new syntax.
process.stdout.write(
  JSON.stringify({
    path: process.execPath,
    version: process.versions.node,
    runsTypeScript: Boolean(process.features.typescript),
  }),
);
