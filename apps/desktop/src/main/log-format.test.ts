import { describe, expect, it } from 'vitest';
import { archivedLogName, formatLogEntry, redact } from './log-format';

const DATE = new Date('2026-12-23T14:00:00.000Z');

describe('redact', () => {
  it('replaces secret fields at any depth, whatever their case', () => {
    expect(
      redact({
        user: 'ada',
        apiKey: 'abc',
        nested: { GitHubToken: 'xyz', list: [{ password: 'p', ok: 1 }] },
        Authorization: 'Bearer abc',
      }),
    ).toEqual({
      user: 'ada',
      apiKey: '[redacted]',
      nested: { GitHubToken: '[redacted]', list: [{ password: '[redacted]', ok: 1 }] },
      Authorization: '[redacted]',
    });
  });

  it('replaces tokens inside ordinary strings', () => {
    const token = `ghp_${'a'.repeat(36)}`;
    expect(redact(`request failed for ${token}`)).toBe('request failed for [redacted]');
    expect(redact('header Bearer abc.def-ghi')).toBe('header [redacted]');
    expect(redact(`github_pat_${'B1_'.repeat(10)}`)).toBe('[redacted]');
  });

  it('keeps errors readable, with their code and cause, and redacts their message', () => {
    const cause = new Error('socket hung up');
    const error = Object.assign(new Error(`bad token ghp_${'z'.repeat(36)}`, { cause }), {
      code: 'BACKEND_START_FAILED',
    });
    const result = redact(error) as Record<string, unknown>;
    expect(result).toMatchObject({
      name: 'Error',
      message: 'bad token [redacted]',
      code: 'BACKEND_START_FAILED',
      cause: { name: 'Error', message: 'socket hung up' },
    });
    expect(result.stack).toEqual(expect.stringContaining('[redacted]'));
  });

  it('copes with circular references', () => {
    const value: Record<string, unknown> = { name: 'loop' };
    value.self = value;
    expect(redact(value)).toEqual({ name: 'loop', self: '[circular]' });
  });

  it("doesn't change the value it was given", () => {
    const value = { token: 'secret' };
    redact(value);
    expect(value.token).toBe('secret');
  });
});

describe('formatLogEntry', () => {
  it('writes one JSON line with time, level, scope, message and details', () => {
    const line = formatLogEntry({
      date: DATE,
      level: 'warn',
      scope: 'ipc',
      data: ['Call rejected', { channel: 'app.getInfo', token: 't' }],
    });
    expect(line).not.toContain('\n');
    expect(JSON.parse(line)).toEqual({
      time: '2026-12-23T14:00:00.000Z',
      level: 'warn',
      scope: 'ipc',
      message: 'Call rejected',
      details: { channel: 'app.getInfo', token: '[redacted]' },
    });
  });

  it('puts other arguments in data and leaves out an empty scope', () => {
    const entry: unknown = JSON.parse(
      formatLogEntry({ date: DATE, level: 'info', data: ['Started', 1, 'x'] }),
    );
    expect(entry).toEqual({
      time: '2026-12-23T14:00:00.000Z',
      level: 'info',
      message: 'Started',
      data: [1, 'x'],
    });
  });
});

describe('archivedLogName', () => {
  it('numbers rotated files before the extension', () => {
    expect(archivedLogName('/logs/main.log', 1)).toBe('/logs/main.1.log');
    expect(archivedLogName('/logs/main', 3)).toBe('/logs/main.3.log');
  });
});
