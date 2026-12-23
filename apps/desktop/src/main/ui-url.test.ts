import { join, resolve, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveUiFile, siteOf } from './ui-url';

const ROOT = resolve('/app/out/renderer');

describe('resolveUiFile', () => {
  it('serves index.html for the root path', () => {
    expect(resolveUiFile(ROOT, 'offtab://ui/')).toBe(join(ROOT, 'index.html'));
  });

  it('serves files inside the UI folder', () => {
    expect(resolveUiFile(ROOT, 'offtab://ui/assets/index.js')).toBe(
      join(ROOT, 'assets', 'index.js'),
    );
  });

  it('decodes encoded characters in file names', () => {
    expect(resolveUiFile(ROOT, 'offtab://ui/assets/a%20b.css')).toBe(
      join(ROOT, 'assets', 'a b.css'),
    );
  });

  it.each([
    'offtab://ui/../../main/index.js',
    'offtab://ui/%2e%2e/main/index.js',
    'offtab://ui/%2e%2e%2fpreload%2findex.cjs',
    'offtab://ui/..%5c..%5cmain%5cindex.js',
    'offtab://ui/%2F..%2F..%2Fetc%2Fpasswd',
  ])('never resolves outside the UI folder: %s', (url) => {
    const file = resolveUiFile(ROOT, url);
    expect(file === null || file.startsWith(ROOT + sep)).toBe(true);
  });

  it('refuses a path that decodes to outside the folder', () => {
    expect(resolveUiFile(ROOT, 'offtab://ui/%2e%2e%2fpreload%2findex.cjs')).toBeNull();
  });

  it.each([
    ['another host', 'offtab://other/index.html'],
    ['another scheme', 'file:///app/out/renderer/index.html'],
    ['malformed encoding', 'offtab://ui/%E0%A4%A'],
  ])('refuses %s', (_label, url) => {
    expect(resolveUiFile(ROOT, url)).toBeNull();
  });
});

describe('siteOf', () => {
  it('gives scheme and host for custom schemes, where URL.origin is "null"', () => {
    const url = new URL('offtab://ui/index.html');
    expect(url.origin).toBe('null');
    expect(siteOf(url)).toBe('offtab://ui');
  });

  it('keeps the port for http URLs', () => {
    expect(siteOf(new URL('http://localhost:5173/'))).toBe('http://localhost:5173');
  });
});
