import { connect } from 'node:net';
import type { Socket } from 'node:net';

const PROTOCOL_VERSION = 1;

interface Reply {
  readonly result?: unknown;
  readonly error?: { readonly code: string; readonly message: string };
}

/** Why a call to Offtab failed. `code` stays the same between versions, unlike `message`. */
export class OfftabError extends Error {
  override readonly name = 'OfftabError';
  readonly code: string;

  constructor(code: string, message: string, options?: { readonly cause?: unknown }) {
    super(message, options);
    this.code = code;
  }
}

/** Reads one line, then hangs up. */
const readLine = async (socket: Socket): Promise<string> => {
  let text = '';
  socket.setEncoding('utf8');
  for await (const chunk of socket) {
    text += String(chunk);
    if (text.endsWith('\n')) return text;
  }
  throw new Error('Offtab hung up without a reply.');
};

const send = async (path: string, call: object): Promise<Reply> => {
  const line = JSON.stringify(call); // Outside the `try`, so a value that isn't JSON says so.
  try {
    const socket = connect(path);
    socket.write(`${line}\n`);
    return JSON.parse(await readLine(socket)) as Reply;
  } catch (cause) {
    throw new OfftabError('OFFTAB_UNREACHABLE', "Offtab didn't answer.", { cause });
  }
};

/** Calls Offtab as the app whose program this is. Each call has its own connection. */
export const callOfftab = async (method: string, params?: unknown): Promise<unknown> => {
  const { OFFTAB_SOCKET: path, OFFTAB_TOKEN: token } = process.env;
  if (!path || !token) {
    throw new OfftabError(
      'NOT_IN_OFFTAB',
      "Offtab didn't start this program, so it can't call it.",
    );
  }
  const { result, error } = await send(path, {
    version: PROTOCOL_VERSION,
    id: 1,
    token,
    method,
    params,
  });
  if (error) throw new OfftabError(error.code, error.message);
  return result;
};
