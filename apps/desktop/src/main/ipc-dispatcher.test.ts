import { describe, expect, it, vi } from 'vitest';
import { OfftabError } from '../shared/errors';
import { IpcDispatcher } from './ipc-dispatcher';
import type { IpcCaller, IpcHandler } from './ipc-dispatcher';

const CALLER: IpcCaller = { kind: 'page', site: 'offtab://ui' };
const INFO = { name: 'Offtab', version: '1.0.0', platform: 'linux' };

const allowAll = (): void => undefined;

const dispatcherWithInfo = (handler: IpcHandler<'app.getInfo'> = () => INFO): IpcDispatcher => {
  const dispatcher = new IpcDispatcher(allowAll);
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
    const result = await new IpcDispatcher(allowAll).dispatch(CALLER, 'app.getInfo', undefined);
    expect(result).toMatchObject({ ok: false, error: { code: 'NO_HANDLER' } });
  });

  it('returns the response and passes the caller to the handler', async () => {
    const handler = vi.fn(() => INFO);
    const dispatcher = dispatcherWithInfo(handler);

    const result = await dispatcher.dispatch(CALLER, 'app.getInfo', undefined);
    expect(result).toEqual({ ok: true, value: INFO });
    expect(handler).toHaveBeenCalledWith(undefined, CALLER);
  });

  it('lets an app call only the channels meant for apps', async () => {
    const app: IpcCaller = { kind: 'app', name: 'hello' };
    const handler = vi.fn(() => INFO);
    const dispatcher = dispatcherWithInfo(handler);
    const enable = vi.fn();
    dispatcher.handle('apps.enable', enable);

    expect(await dispatcher.dispatch(app, 'app.getInfo', undefined)).toEqual({
      ok: true,
      value: INFO,
    });
    expect(handler).toHaveBeenCalledWith(undefined, app);
    const refused = await dispatcher.dispatch(app, 'apps.enable', { name: 'hello' });
    expect(refused).toMatchObject({ ok: false, error: { code: 'FORBIDDEN_CHANNEL' } });
    expect(enable).not.toHaveBeenCalled();
  });

  it("doesn't run the handler when the caller has no permission", async () => {
    const checkAccess = vi.fn(() => {
      throw new OfftabError('PERMISSION_DENIED', 'Ask first.');
    });
    const dispatcher = new IpcDispatcher(checkAccess);
    const handler = vi.fn();
    dispatcher.handle('badges.set', handler);

    const request = { name: 'hello', badge: 1 };
    expect(await dispatcher.dispatch(CALLER, 'badges.set', request)).toEqual({
      ok: false,
      error: { code: 'PERMISSION_DENIED', message: 'Ask first.' },
    });
    expect(checkAccess).toHaveBeenCalledWith(CALLER, 'badges.set', request);
    expect(handler).not.toHaveBeenCalled();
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

  it('reports each rejection with the original error, but never the request', async () => {
    const onReject = vi.fn();
    const crash = new Error('disk full');
    const dispatcher = new IpcDispatcher(allowAll, onReject);
    dispatcher.handle('app.getInfo', () => {
      throw crash;
    });
    dispatcher.handle('ui.setTheme', () => undefined);

    await dispatcher.dispatch(CALLER, 'app.getInfo', undefined);
    await dispatcher.dispatch(CALLER, 'ui.setTheme', { theme: 'secret-token-value' });

    expect(onReject).toHaveBeenNthCalledWith(1, {
      channel: 'app.getInfo',
      code: 'INTERNAL_ERROR',
      caller: CALLER,
      cause: crash,
    });
    const invalid = onReject.mock.calls[1]?.[0] as { code: string; cause: unknown };
    expect(invalid.code).toBe('INVALID_REQUEST');
    expect(JSON.stringify(invalid.cause)).not.toContain('secret-token-value');
  });

  it('refuses a second handler for the same channel', () => {
    expect(() => {
      dispatcherWithInfo().handle('app.getInfo', () => INFO);
    }).toThrow(OfftabError);
  });
});
