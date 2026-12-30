import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHECK_INTERVAL_MS, createUpdater, SHOW_STATUS_MS } from './updater';

const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() };
const NOW = new Date('2026-12-30T14:05:00Z');

const createTestUpdater = () => {
  const steps: string[] = [];
  const step = (name: string) => () => {
    steps.push(name);
    return Promise.resolve();
  };
  const stopApps = vi.fn(step('stop apps'));
  const restartAfterFailure = vi.fn(step('restart'));
  const source = {
    findNewer: vi.fn<() => Promise<string | null>>().mockResolvedValue(null),
    canInstall: vi.fn(() => Promise.resolve(true)),
    download: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
    install: vi.fn(step('install')),
  };
  const updater = createUpdater({ source, stopApps, restartAfterFailure, logger });
  return { source, steps, stopApps, updater };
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

    const listener = vi.fn();
    updater.onChange(listener);
    const checking = updater.check();
    await vi.waitFor(() => {
      expect(updater.getStatus()).toEqual({ state: 'downloading', version: '0.2.0' });
    });
    finishDownload();
    await checking;
    expect(updater.getStatus()).toEqual({ state: 'ready', version: '0.2.0' });
    expect(listener).toHaveBeenLastCalledWith({ state: 'ready', version: '0.2.0' });
  });

  it("only says there's a newer version when it can't install one", async () => {
    const { source, updater } = createTestUpdater();
    source.canInstall.mockResolvedValue(false);
    source.findNewer.mockResolvedValue('0.2.0');
    await updater.check();
    expect(updater.getStatus()).toEqual({ state: 'available', version: '0.2.0' });
    expect(source.download).not.toHaveBeenCalled();

    source.findNewer.mockResolvedValue('0.3.0');
    await updater.check();
    expect(updater.getStatus()).toEqual({ state: 'available', version: '0.3.0' });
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
    const nothing = () => Promise.resolve();
    const deps = { stopApps: nothing, restartAfterFailure: nothing, logger };
    const updater = createUpdater({ source: undefined, ...deps });
    await updater.check();
    await updater.install();
    expect(updater.getStatus()).toEqual({ state: 'off' });
  });
});

describe('install', () => {
  const createReadyUpdater = async () => {
    const test = createTestUpdater();
    test.source.findNewer.mockResolvedValue('0.2.0');
    await test.updater.check();
    return test;
  };

  it('installs once every app has stopped', async () => {
    const { steps, stopApps, updater } = await createReadyUpdater();
    let finishStopping = (): void => undefined;
    stopApps.mockReturnValue(
      new Promise<void>((resolve) => {
        finishStopping = resolve;
      }),
    );
    const installing = updater.install();
    expect(updater.getStatus()).toEqual({ state: 'installing', version: '0.2.0' });
    await vi.advanceTimersByTimeAsync(SHOW_STATUS_MS * 2);
    expect(steps).toEqual([]);

    finishStopping();
    await installing;
    expect(steps).toEqual(['install']);
  });

  it('gives the window time to show it', async () => {
    const { steps, updater } = await createReadyUpdater();
    const installing = updater.install();
    await vi.advanceTimersByTimeAsync(SHOW_STATUS_MS - 1);
    expect(steps).toEqual(['stop apps']);
    await vi.advanceTimersByTimeAsync(1);
    await installing;
    expect(steps).toEqual(['stop apps', 'install']);
  });

  it('opens this version again if the install fails', async () => {
    const { source, steps, updater } = await createReadyUpdater();
    source.install.mockRejectedValue(new Error('The user cancelled'));
    const installing = updater.install();
    await vi.advanceTimersByTimeAsync(SHOW_STATUS_MS);
    await installing;
    expect(steps).toEqual(['stop apps', 'restart']);
  });

  it('does nothing until an update is ready, or a second time', async () => {
    const { steps, updater } = createTestUpdater();
    await updater.install();
    expect(steps).toEqual([]);

    const ready = await createReadyUpdater();
    const both = Promise.all([ready.updater.install(), ready.updater.install()]);
    await vi.advanceTimersByTimeAsync(SHOW_STATUS_MS);
    await both;
    expect(ready.steps).toEqual(['stop apps', 'install']);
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
