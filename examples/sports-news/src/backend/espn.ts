import { XMLParser } from 'fast-xml-parser';
import { SPORTS } from '../shared/sports.ts';
import type { Sport } from '../shared/sports.ts';

/** Read https://www.espn.com/espn/news/story?page=rssinfo before you change how stories look. */
const FEEDS = 'https://www.espn.com/espn/rss';
const TIMEOUT_MS = 15_000;
const MAX_BYTES = 2_000_000;

/** As ESPN wrote it. Its terms don't allow changes to the title, the summary or the link. */
export interface Story {
  readonly id: string;
  readonly sport: Sport;
  readonly title: string;
  readonly summary: string;
  readonly link: string;
  /** In milliseconds since 1970. */
  readonly publishedAt: number;
}

const parser = new XMLParser({
  // A title such as `76` is text too.
  parseTagValue: false,
  // Otherwise a feed with one story gives an object.
  isArray: (name) => name === 'item',
});

const download = async (sport: Sport): Promise<Response> => {
  const { path } = SPORTS.find(({ id }) => id === sport) ?? SPORTS[0];
  try {
    return await fetch(`${FEEDS}/${path}/news`, {
      headers: { 'User-Agent': 'sports-news-example/1.0' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw new Error("Couldn't reach ESPN.", { cause: error });
  }
};

/** Stops if the answer is far bigger than a feed should be. */
const readText = async (response: Response): Promise<string> => {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of response.body ?? []) {
    size += chunk.length;
    if (size > MAX_BYTES) throw new Error('The feed is too big.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
};

const isWebLink = (link: string): boolean => URL.parse(link)?.protocol === 'https:';

/** `undefined` if something is missing, as the story can't be shown then. */
const readStory = (item: unknown, sport: Sport): Story | undefined => {
  const { guid, title, description, link, pubDate } = item as Record<string, unknown>;
  const publishedAt = Date.parse(String(pubDate));
  if (typeof guid !== 'string' || typeof title !== 'string' || title === '') return undefined;
  if (typeof link !== 'string' || !isWebLink(link) || Number.isNaN(publishedAt)) return undefined;
  const summary = typeof description === 'string' ? description : '';
  return { id: guid, sport, title, summary, link, publishedAt };
};

interface Feed {
  readonly rss: { readonly channel: { readonly item?: readonly unknown[] } };
}

const readFeed = (xml: string, sport: Sport): Story[] => {
  const { rss } = parser.parse(xml) as Feed;
  const { item: items = [] } = rss.channel;
  return items.map((item) => readStory(item, sport)).filter((story) => story !== undefined);
};

/** The stories in a sport's feed now. */
export const getStories = async (sport: Sport): Promise<Story[]> => {
  const response = await download(sport);
  if (!response.ok) throw new Error(`ESPN answered with an error (${String(response.status)}).`);
  try {
    return readFeed(await readText(response), sport);
  } catch (error) {
    throw new Error("Sports News can't read ESPN's answer.", { cause: error });
  }
};
