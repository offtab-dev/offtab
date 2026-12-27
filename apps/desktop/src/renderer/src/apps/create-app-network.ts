import type { AppNetwork } from '@offtab/app-sdk';

const rejectOnAbort = (signal: AbortSignal): Promise<never> =>
  new Promise((_resolve, reject) => {
    signal.addEventListener(
      'abort',
      () => {
        reject(signal.reason as Error);
      },
      { once: true },
    );
  });

/** The SDK's `fetch` for one app. The main process sends the request, and checks the host. */
export const createAppNetwork = (name: string): AppNetwork => {
  const { invoke } = window.offtab;
  return {
    fetch: async (input, init) => {
      const request = new Request(input, init);
      const { url, method, headers, signal } = request;
      const body = new Uint8Array(await request.arrayBuffer());
      signal.throwIfAborted();

      const sent = invoke('network.fetch', {
        name,
        request: { url, method, headers: [...headers], body },
      });
      const { body: content, ...details } = await Promise.race([sent, rejectOnAbort(signal)]);
      // Some statuses, such as 204, refuse even an empty body.
      return new Response(content.length === 0 ? null : content, details);
    },
  };
};
