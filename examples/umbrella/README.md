# Umbrella

Tells you before it rains. It shows how an app calls a free API, from its backend and from a page,
and how to send each alert only once.

## Try it

In Offtab, open **Manage apps** and choose **Add app**, then **Try an example**. Add **Umbrella** and turn it
on.

Open **Umbrella**, choose **Choose a town** and search for yours. Postcodes may not work.
To change it, open **Settings** and choose the cross beside your town. That clears it, and Umbrella
asks for nothing until you choose another.

## When it tells you

Umbrella checks the forecast every 30 minutes. An hour counts as rainy if the chance of rain is 50% or
more and at least 0.1 mm is due. Snow doesn't count.

You get one alert for each spell of rain, 2 hours before it starts. You can change that in
**Settings**. One dry hour doesn't end a spell, so a showery day sends few alerts.

The sidebar shows when the next rain starts, if that's in the next 12 hours.

## The weather data

The data is from [Open-Meteo](https://open-meteo.com/), under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). You don't need an account or a key. If you
build on this app:

- The free API is only for non-commercial use, with fewer than 10,000 calls a day. Read
  [its terms](https://open-meteo.com/en/terms).
- Keep the link to Open-Meteo beside the forecast.

Open-Meteo gets what you search for, your town's position and your IP address. Umbrella sends nothing
until you search for a town.

## Change it

Edit the files in your apps folder, then
[restart the app](https://github.com/offtab-dev/offtab/blob/main/docs/first-app.md#change-it). Offtab builds the pages and shows the change.

To run the tests, use `npm install` and then `npm test`, in the app's folder.

To work on the copy in [Offtab's repo](https://github.com/offtab-dev/offtab) instead, run `pnpm install`
there. Then put a symlink to this folder in your apps folder.

## What's here

- `app.json`: the app's name, pages, backend and permissions, and its settings with their defaults.
- `server.js`: the backend. It only answers requests from Offtab.
- `lib/rain-check.js`: checks the forecast, sends the alerts and sets the badge.
- `lib/forecast.js`: asks Open-Meteo.
- `lib/find-rain.js`: finds the spells of rain, and decides which one to send an alert about.
- `lib/check-forever.js`: the timer.
- `src/ui/index.tsx` and `src/ui/forecast.tsx`: the page with the forecast.
- `src/ui/settings.tsx` and `src/ui/town-settings.tsx`: the Settings page.
- `src/ui/find-towns.ts`: the search for a town.

See [Websites and APIs](https://github.com/offtab-dev/offtab/blob/main/docs/app-sdk.md#websites-and-apis) and
[Add a backend](https://github.com/offtab-dev/offtab/blob/main/docs/backends.md).
