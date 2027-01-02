import { Badge, Card } from '@offtab/app-sdk';
import { labelOf } from '../shared/sports.ts';
import { formatAge } from './describe-news.ts';
import type { Match } from './sports-news-api.ts';

/** Opens on ESPN. Its terms don't allow changes to the title or the link. */
const StoryRow = ({ story }: { readonly story: Match }) => (
  <li className="border-t border-line first:border-t-0">
    <a
      href={story.link}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-3 px-4 py-3 hover:bg-hover"
    >
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{story.title}</span>
        <span className="block text-xs text-muted">
          {labelOf(story.sport)} · {formatAge(story.publishedAt, Date.now())}
        </span>
      </span>
      {story.word !== null && <Badge tone="accent">{story.word}</Badge>}
    </a>
  </li>
);

export const StoryList = ({ stories }: { readonly stories: readonly Match[] }) => (
  <Card className="overflow-hidden p-0!">
    <ul aria-label="Stories">
      {stories.map((story) => (
        <StoryRow key={story.id} story={story} />
      ))}
    </ul>
  </Card>
);
