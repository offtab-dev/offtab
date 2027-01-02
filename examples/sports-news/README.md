# Sports News

Shows sports news, and tells you when there's more. You can choose words to look for, such as your team.
It shows an app in TypeScript whose backend uses a package from npm. Offtab installs the package and builds the backend.

## Try it

In Offtab, open **Manage apps** and choose **Add app**, then **Try an example**. Add **Sports News** and turn it
on. Offtab installs the package that reads the feeds, so the first time needs the internet.

Open **Sports News** and choose **Open Settings**. Turn on a sport: football, the NFL, the NBA or
motorsports. You can also add words, to only see stories that mention them.

## What it finds

Without any words, you get every story. With some, Sports News looks for them in each headline and
summary. A word can be a phrase, such as "Real
Madrid". Capitals and accents don't matter, but it only finds whole words: "Ham" doesn't find "Hamilton".

The page shows the stories that are in the feeds now. ESPN takes them out after a few days.

## When it tells you

It checks every hour. You get one alert for each new story, or a single one if more than three come at
once. Stories that are already there when you change your words or add a sport go on the page without an alert.

## The news

The news is from [ESPN's feeds](https://www.espn.com/espn/news/story?page=rssinfo). You don't need an
account or a key. If you build on this app, read the terms on that page and
[ESPN's general terms](https://disneytermsofuse.com/english/) first. Among other things:

- Don't change a headline, a summary or a link.
- Say that the stories are from ESPN, and link to them there.
- Don't add adverts.
- Only use it for yourself, not for a business.

ESPN gets your IP address and which sports you chose, but not your words. Sports News asks for nothing
until you turn on a sport.

## Change it

Edit the files in your apps folder, then
[restart the app](https://github.com/offtab-dev/offtab/blob/main/docs/first-app.md#change-it). Offtab builds the pages and the backend, and
shows the change.

To run the tests, use `npm install` and then `npm test`, in the app's folder.

To work on the copy in [Offtab's repo](https://github.com/offtab-dev/offtab) instead, run `pnpm install`
there. Then put a symlink to this folder in your apps folder.

## What's here

- `app.json`: the app's name, pages, backend and permissions, and its settings with their defaults.
- `src/backend/index.ts`: the backend. It only answers requests from Offtab.
- `src/backend/news-check.ts`: checks the news and sends the alerts.
- `src/backend/espn.ts`: reads ESPN's feeds, with `fast-xml-parser`.
- `src/backend/find-news.ts`: finds the stories with your words, and which are new.
- `src/backend/check-forever.ts`: the timer.
- `src/shared`: what the backend and the pages both use, such as the sports.
- `src/ui/index.tsx` and `src/ui/story-list.tsx`: the page with the stories.
- `src/ui/settings.tsx` and `src/ui/word-settings.tsx`: the Settings page.

See [Packages](https://github.com/offtab-dev/offtab/blob/main/docs/react.md#packages) and
[Add a backend](https://github.com/offtab-dev/offtab/blob/main/docs/backends.md).
