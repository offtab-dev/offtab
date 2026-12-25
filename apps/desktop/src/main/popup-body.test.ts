import { expect, it } from 'vitest';
import { popupBody } from './popup-body';

const BODY = '<a href="file:///tmp">Tom & Jo</a> 2 < 3';

it('shows markup as plain text on Linux', () => {
  expect(popupBody(BODY, 'linux')).toBe(
    '&lt;a href="file:///tmp"&gt;Tom &amp; Jo&lt;/a&gt; 2 &lt; 3',
  );
});

it.each(['darwin', 'win32'] as const)('leaves the text alone on %s', (platform) => {
  expect(popupBody(BODY, platform)).toBe(BODY);
});
