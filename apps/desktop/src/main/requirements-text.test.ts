import { expect, it } from 'vitest';
import { pointsElsewhere } from './requirements-text';

it.each([
  '',
  'flask',
  'flask[async]>=3.0,<4 ; python_version >= "3.10"',
  '# See https://example.com/docs\r\nflask==3.0.0\r\n',
  'flask==3.0.0  # via -r requirements.in',
  'flask==3.0.0 \\\n    --hash=sha256:abc \\\n    --hash=sha256:def',
])('trusts a plain list of packages: %j', (text) => {
  expect(pointsElsewhere(text)).toBe(false);
});

it.each([
  '-r other.txt',
  'flask\n  --constraint limits.txt',
  '-e .',
  '.',
  './lib',
  String.raw`wheels\lib.whl`,
  'lib-1.0-py3-none-any.whl',
  'lib-1.0.tar.gz',
  'lib @ https://example.com/lib.zip',
  'git+https://example.com/lib',
])('notices what may change: %j', (text) => {
  expect(pointsElsewhere(text)).toBe(true);
});
