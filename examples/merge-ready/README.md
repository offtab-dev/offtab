# Merge Ready

Says when one of your GitHub pull requests can be merged. GitHub tells you about each review, but not
when the last one you need is in. It shows how an app uses a secret token: the user enters it in the
app's Settings, Offtab encrypts it, and only the backend reads it.

## Try it

From the root of this repo:

```sh
pnpm install
```

Copy this folder into your apps folder, or put a symlink to it there. Then turn on **Merge Ready** in
**Manage apps**.

## Add a token

1. [Create a fine-grained token](https://github.com/settings/personal-access-tokens/new?name=Merge+Ready&pull_requests=read)
   on GitHub. The link fills in the name and the permission.
2. For the resource owner, choose yourself, or the organisation with the repositories. A token only
   covers one, and some organisations have to approve it first.
3. For repository access, choose **Only select repositories** and pick the ones to watch, or choose
   **All repositories**. With **Public repositories**, GitHub hides the permission you need.
4. Under permissions, check that **Pull requests** is there and read-only. If it isn't, add it.
5. Copy the token. In Offtab, open **Settings** at the top of Merge Ready's page, paste it and choose
   **Save**.

It then says "Connected as" and your GitHub name. If it doesn't, it says why.

## What counts as ready

A pull request is ready when it isn't a draft, has the approvals its repository needs, passes its
checks and has no conflicts. If its repository doesn't need reviews, one approval is enough.

Merge Ready looks at up to 100 open pull requests of yours. You get one alert each time one becomes
ready, and the sidebar shows how many are ready now.

## Change it

After an edit, [restart the app](../../docs/first-app.md#change-it). Offtab builds the pages and shows the
change. This needs the symlink, because a copy doesn't change.

To run the tests, use `pnpm --filter merge-ready test`.

## What's here

- `app.json`: the app's name, pages, backend and permissions, and its settings with their defaults.
- `server.js`: the backend. It only answers requests from Offtab.
- `lib/pull-request-check.js`: reads the token, checks GitHub, sends the alerts and sets the badge.
- `lib/github.js` and `lib/pull-requests.graphql`: ask GitHub.
- `lib/read-pull-request.js`: works out what each pull request is waiting for.
- `lib/find-ready.js`: decides which ones to send an alert about.
- `lib/check-forever.js`: the timer.
- `src/ui/index.tsx`: the page with the pull requests.
- `src/ui/settings.tsx` and `src/ui/token-settings.tsx`: the Settings page.

See [Secrets](../../docs/app-sdk.md#secrets) and [Add a backend](../../docs/backends.md).
