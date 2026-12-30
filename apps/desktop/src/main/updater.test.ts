import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHECK_INTERVAL_MS, createUpdater } from './updater';

const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() };
const NOW = new Date('2026-12-30T14:05:00Z');

const createTestUpdater = () => {
  const source = {
    findNewer: vi.fn<() => Promise<string | null>>().mockResolvedValue(null),
    download: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  };
  return { source, updater: createUpdater({ source, logger }) };
};

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('check', () => {
  it('says when it last found nothing newer', async () => {
    const { source, updater } = createTestUpdater();
    expect(updater.getStatus()).toEqual({ state: 'idle', checkedAt: null });

    const checking = updater.check();
    expect(updater.getStatus()).toEqual({ state: 'checking' });
    await checking;
    expect(updater.getStatus()).toEqual({ state: 'idle', checkedAt: NOW.getTime() });
    expect(source.download).not.toHaveBeenCalled();
  });

  it('downloads a newer version', async () => {
    const { source, updater } = createTestUpdater();
    source.findNewer.mockResolvedValue('0.2.0');
    let finishDownload = (): void => undefined;
    const download = new Promise<void>((resolve) => {
      finishDownload = resolve;
    });
    source.download.mockReturnValue(download);

    const checking = updater.check();
    await vi.waitFor(() => {
      expect(updater.getStatus()).toEqual({ state: 'downloading', version: '0.2.0' });
    });
    finishDownload();
    await checking;
    expect(updater.getStatus()).toEqual({ state: 'ready', version: '0.2.0' });
  });

  it('does one check at a time', async () => {
    const { source, updater } = createTestUpdater();
    await Promise.all([updater.check(), updater.check()]);
    expect(source.findNewer).toHaveBeenCalledOnce();
  });

  it('leaves a downloaded update alone', async () => {
    const { source, updater } = createTestUpdater();
    source.findNewer.mockResolvedValue('0.2.0');
    await updater.check();
    await updater.check();
    expect(source.findNewer).toHaveBeenCalledOnce();
    expect(updater.getStatus()).toEqual({ state: 'ready', version: '0.2.0' });
  });

  it('can try again after a check or a download fails', async () => {
    const { source, updater } = createTestUpdater();
    source.findNewer.mockRejectedValueOnce(new Error('No internet'));
    await updater.check();
    expect(updater.getStatus()).toEqual({ state: 'failed' });

    source.findNewer.mockResolvedValue('0.2.0');
    source.download.mockRejectedValueOnce(new Error('sha512 checksum mismatch'));
    await updater.check();
    expect(updater.getStatus()).toEqual({ state: 'failed' });

    await updater.check();
    expect(updater.getStatus()).toEqual({ state: 'ready', version: '0.2.0' });
  });

  it('does nothing when Offtab has no updates', async () => {
    const updater = createUpdater({ source: undefined, logger });
    await updater.check();
    expect(updater.getStatus()).toEqual({ state: 'off' });
  });
});

describe('keepChecking', () => {
  it('checks now, then every few hours', async () => {
    const { source, updater } = createTestUpdater();
    updater.keepChecking();
    expect(source.findNewer).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(CHECK_INTERVAL_MS - 1);
    expect(source.findNewer).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(source.findNewer).toHaveBeenCalledTimes(2);
  });
});
