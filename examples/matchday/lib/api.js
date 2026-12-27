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
  ['/api/status', getStatus],
  ['/api/teams', getTeams],
  ['/api/fixtures', getFixtures],
]);

/**
 * What the page can ask for. Gives a status and a JSON body, which has a `message` when something
 * is wrong.
 */
export const createApi =
  ({ pickSource }) =>
  async (url) => {
    const { pathname, searchParams } = new URL(url, 'http://localhost');
    const route = ROUTES.get(pathname);
    if (!route) return { status: NOT_FOUND, body: { message: "There's nothing here." } };
    try {
      return await route(await pickSource(), searchParams);
    } catch (error) {
      process.stderr.write(`${error.message}\n`);
      return { status: BAD_GATEWAY, body: { message: error.message } };
    }
  };
