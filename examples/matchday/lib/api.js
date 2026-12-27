const OK = 200;
const BAD_REQUEST = 400;
const NOT_FOUND = 404;
const BAD_GATEWAY = 502;

const GAMEWEEK = /^[1-9]\d?$/;

const getStatus = async ({ name, source }) => ({
  status: OK,
  body: { source: name, gameweek: await source.getCurrentGameweek() },
});

const getTeams = async ({ source }) => ({ status: OK, body: await source.getTeams() });

/** One gameweek's fixtures, or the whole season's without `?gameweek=`. */
const getFixtures = async ({ source }, query) => {
  const gameweek = query.get('gameweek');
  if (gameweek === null) return { status: OK, body: await source.getFixtures() };
  if (!GAMEWEEK.test(gameweek)) {
    return { status: BAD_REQUEST, body: { message: "That isn't a gameweek." } };
  }
  return { status: OK, body: await source.getFixtures({ gameweek: Number(gameweek) }) };
};

const ROUTES = new Map([
  ['GET /api/status', getStatus],
  ['GET /api/teams', getTeams],
  ['GET /api/fixtures', getFixtures],
]);

/**
 * What the page can ask for. `POST /api/check` calls `checkNow`, for after a setting changes. Gives a status and a JSON body, which has a `message` when something
 * is wrong.
 */
export const createApi =
  ({ pickSource, checkNow }) =>
  async ({ method, url }) => {
    const { pathname, searchParams } = new URL(url, 'http://localhost');
    const name = `${method} ${pathname}`;
    if (name === 'POST /api/check') {
      checkNow();
      return { status: OK, body: null };
    }
    const route = ROUTES.get(name);
    if (!route) return { status: NOT_FOUND, body: { message: "There's nothing here." } };
    try {
      return await route(await pickSource(), searchParams);
    } catch (error) {
      process.stderr.write(`${error.message}\n`);
      return { status: BAD_GATEWAY, body: { message: error.message } };
    }
  };
