import { OfftabError } from '../shared/errors';
import type { WebAnswer, WebRequest } from '../shared/web-request';
import type { HostCheck } from './app-permissions';
import type { Reply } from './send-request';

/** The same as browsers. */
const MAX_REDIRECTS = 20;

interface FetchDeps {
  readonly checkHost: HostCheck;
  readonly send: (request: WebRequest) => Promise<Reply>;
}

/** Leaves out what the next site mustn't get, as browsers do. */
const followRedirect = (request: WebRequest, method: string, url: string): WebRequest => {
  const dropped = new Set<string>();
  if (new URL(url).origin !== new URL(request.url).origin) dropped.add('authorization');
  const isSameMethod = method === request.method;
  if (!isSameMethod) dropped.add('content-type');
  return {
    url,
    method,
    headers: request.headers.filter(([name]) => !dropped.has(name.toLowerCase())),
    body: isSameMethod ? request.body : new Uint8Array(),
  };
};

/** Sends an app's request, if it may connect to the host and to any it's redirected to. */
export const createAppFetch = ({ checkHost, send }: FetchDeps) => {
  const sendTo = async (host: string, request: WebRequest): Promise<Reply> => {
    try {
      return await send(request);
    } catch (error) {
      throw new OfftabError('NETWORK_ERROR', `Couldn't connect to ${host}.`, { cause: error });
    }
  };

  return async (app: string, first: WebRequest): Promise<WebAnswer> => {
    let request = first;
    for (let count = 0; count <= MAX_REDIRECTS; count += 1) {
      const url = new URL(request.url);
      checkHost(app, url);
      const reply = await sendTo(url.hostname, request);
      if (reply.kind === 'answer') return reply.answer;
      request = followRedirect(request, reply.method, reply.url);
    }
    throw new OfftabError('NETWORK_ERROR', 'The site redirected too many times.');
  };
};

export type AppFetch = ReturnType<typeof createAppFetch>;
