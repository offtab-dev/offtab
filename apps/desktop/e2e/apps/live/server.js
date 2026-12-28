import { createServer } from 'node:http';
import { text } from './text.js';

/** Answers with the same text as the page. */
const server = createServer((_request, response) => {
  response.end(text);
});
server.listen(Number(process.env.PORT), '127.0.0.1');
