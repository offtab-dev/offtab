import { connect } from 'node:net';

/** Says whether it can connect to the socket it's given. */
const socket = connect(process.argv[2] ?? '');
socket.on('connect', () => {
  process.stdout.write('connected');
  socket.end();
});
socket.on('error', (error: NodeJS.ErrnoException) => {
  process.stdout.write(error.code ?? 'failed');
});
