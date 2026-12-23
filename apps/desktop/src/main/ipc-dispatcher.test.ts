import { describe, expect, it } from 'vitest';
import { OfftabError } from '../shared/errors';
import { IpcDispatcher } from './ipc-dispatcher';
import type { IpcHandler } from './ipc-dispatcher';

const CALLER = { site: 'offtab://ui' };
const INFO = { name: 'Offtab', version: '1.0.0', platform: 'linux' };

const dispatcherWithInfo = (handler: IpcHandler<'app.getInfo'> = () => INFO): IpcDispatcher => {
  const dispatcher = new IpcDispatcher();
  dispatcher.handle('app.getInfo', handler);
  return dispatcher;
};

describe('IpcDispatcher', () => {
  it('rejects an unknown channel', async () => {
    const result = await dispatcherWithInfo().dispatch(CALLER, 'app.deleteEverything', undefined);
    expect(result).toEqual({
      ok: false,
      error: { code: 'UNKNOWN_CHANNEL', message: 'Unknown channel: app.deleteEverything' },
    });
  });

  it('rejects inherited object keys as channels', async () => {
    const result = await dispatcherWithInfo().dispatch(CALLER, 'toString', undefined);
    expect(result).toMatchObject({ ok: false, error: { code: 'UNKNOWN_CHANNEL' } });
  });

  it('rejects a request that fails its schema', async () => {
    const result = await dispatcherWithInfo().dispatch(CALLER, 'app.getInfo', { extra: true });
    expect(result).toMatchObject({ ok: false, error: { code: 'INVALID_REQUEST' } });
  });

  it('rejects a channel with no handler', async () => {
    const result = await new IpcDispatcher().dispatch(CALLER, 'app.getInfo', undefined);
    expect(result).toMatchObject({ ok: false, error: { code: 'NO_HANDLER' } });
  });

  it('returns the response and passes the caller to the handler', async () => {
    let seenSite = '';
    const dispatcher = dispatcherWithInfo((_request, caller) => {
      seenSite = caller.site;
      return INFO;
    });

    const result = await dispatcher.dispatch(CALLER, 'app.getInfo', undefined);
    expect(result).toEqual({ ok: true, value: INFO });
    expect(seenSite).toBe('offtab://ui');
  });

  it('passes on the code of an OfftabError', async () => {
    const dispatcher = dispatcherWithInfo(() => {
      throw new OfftabError('APP_BUSY', 'Try again.');
    });
    const result = await dispatcher.dispatch(CALLER, 'app.getInfo', undefined);
    expect(result).toEqual({ ok: false, error: { code: 'APP_BUSY', message: 'Try again.' } });
  });

  it('hides the message of an unexpected error', async () => {
    const dispatcher = dispatcherWithInfo(() => {
      throw new Error('secret path /home/someone');
    });
    const result = await dispatcher.dispatch(CALLER, 'app.getInfo', undefined);
    expect(result).toEqual({
      ok: false,
      error: { code: 'INTERNAL_ERROR', message: 'app.getInfo failed.' },
    });
  });

  it('rejects a response that fails its schema', async () => {
    const dispatcher = dispatcherWithInfo(
      () => ({ ...INFO, version: 1 }) as unknown as typeof INFO,
    );
    const result = await dispatcher.dispatch(CALLER, 'app.getInfo', undefined);
    expect(result).toMatchObject({ ok: false, error: { code: 'INVALID_RESPONSE' } });
  });

  it('refuses a second handler for the same channel', () => {
    expect(() => {
      dispatcherWithInfo().handle('app.getInfo', () => INFO);
    }).toThrow(OfftabError);
  });
});
