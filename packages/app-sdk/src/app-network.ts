/** Calls websites and APIs. An app's pages can't do this with the browser's own `fetch`. */
export interface AppNetwork {
  /**
   * Like the browser's `fetch`, for the hosts in the app's `network` permission. It sends no
   * cookies, and answers once the whole body has arrived.
   */
  readonly fetch: (input: string | URL, init?: RequestInit) => Promise<Response>;
}
