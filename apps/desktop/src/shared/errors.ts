/** Base class for errors Offtab raises on purpose. `code` is stable; messages may change. */
export class OfftabError extends Error {
  override name = 'OfftabError';

  constructor(
    readonly code: string,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
  }
}
