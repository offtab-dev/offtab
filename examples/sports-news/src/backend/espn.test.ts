import { afterEach, expect, it, vi } from 'vitest';
import { getStories } from './espn.ts';

const STORY = `<item>
  <title><![CDATA[City & United draw 2-2 <live>]]></title>
  <description><![CDATA[Two late goals. ]]></description>
  <link>https://www.espn.com/soccer/story/_/id/1/draw</link>
  <pubDate>Sat, 2 Jan 2027 06:58:02 EST</pubDate>
  <guid>US-EN-1</guid>
</item>`;

const createFeed = (items: string): string =>
  `<?xml version="1.0"?><rss version="2.0"><channel><title>News</title>${items}</channel></rss>`;

const answerWith = (body: string, init?: ResponseInit) => {
  const fetch = vi.fn<(url: string) => Promise<Response>>(() =>
    Promise.resolve(new Response(body, init)),
  );
  vi.stubGlobal('fetch', fetch);
  return fetch;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

it('reads a story without changing it', async () => {
  const fetch = answerWith(createFeed(STORY));
  expect(await getStories('football')).toEqual([
    {
      id: 'US-EN-1',
      sport: 'football',
      title: 'City & United draw 2-2 <live>',
      summary: 'Two late goals. ',
      link: 'https://www.espn.com/soccer/story/_/id/1/draw',
      publishedAt: Date.parse('2027-01-02T11:58:02Z'),
    },
  ]);
  expect(fetch.mock.calls[0]?.[0]).toBe('https://www.espn.com/espn/rss/soccer/news');
});

it('keeps a title that looks like a number, and one without a summary', async () => {
  answerWith(
    createFeed(STORY.replace(/<title>.*<\/title>/, '<title>76</title>').replace(/<desc.*ion>/, '')),
  );
  expect(await getStories('nba')).toMatchObject([{ title: '76', summary: '' }]);
});

it.each([
  ['no guid', /<guid>.*<\/guid>/, ''],
  ['no title', /<title>.*<\/title>/, '<title></title>'],
  ['no date', /<pubDate>.*<\/pubDate>/, ''],
  ['a link that is not https', /https:/, 'javascript:'],
])('leaves out a story with %s', async (_name, from, to) => {
  answerWith(createFeed(STORY.replace(from, to) + STORY));
  expect(await getStories('nfl')).toHaveLength(1);
});

it('leaves out a story that stops halfway', async () => {
  answerWith(createFeed(STORY).replace(/<\/item>.*/s, '</item><item><title>Half a'));
  expect(await getStories('nfl')).toHaveLength(1);
});

it('gives nothing for a feed with no stories', async () => {
  answerWith(createFeed(''));
  expect(await getStories('nfl')).toEqual([]);
});

it.each([
  ['a web page', '<!DOCTYPE html><html><body>Sorry</body></html>'],
  ['nothing', ''],
  ['far too much', createFeed(STORY.repeat(10_000))],
])('gives a clear message for %s', async (_name, body) => {
  answerWith(body);
  await expect(getStories('football')).rejects.toThrow("Sports News can't read ESPN's answer.");
});

it('gives a clear message when it cannot reach ESPN, or is refused', async () => {
  answerWith('', { status: 503 });
  await expect(getStories('football')).rejects.toThrow('ESPN answered with an error (503).');
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('fetch failed')));
  await expect(getStories('football')).rejects.toThrow("Couldn't reach ESPN.");
});
