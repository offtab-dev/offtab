const HOUR_MS = 3_600_000;
const WET_CHANCE = 50;
const WET_MILLIMETRES = 0.1;
/** 2 hours: a forecast can move the start of the same rain by this much. */
const MOVED_MS = 7_200_000;

/**
 * Wet hours in a row, in milliseconds since 1970.
 *
 * @typedef {object} Spell
 * @property {number} startsAt
 * @property {number} endsAt
 * @property {number} chance In its first hour, in per cent.
 */

/** @param {import('./forecast.js').Hour} hour */
export const isWet = ({ chance, millimetres, isSnow }) =>
  !isSnow && chance >= WET_CHANCE && millimetres >= WET_MILLIMETRES;

/** Whether only one dry hour, or none, is between them. */
const isSoonAfter = (startsAt, endsAt) => startsAt <= endsAt + HOUR_MS;

/** @returns {Spell[]} */
export const findSpells = (hours) => {
  const spells = [];
  for (const hour of hours.filter(isWet)) {
    const last = spells.at(-1);
    const endsAt = hour.startsAt + HOUR_MS;
    if (last && isSoonAfter(hour.startsAt, last.endsAt)) last.endsAt = endsAt;
    else spells.push({ startsAt: hour.startsAt, endsAt, chance: hour.chance });
  }
  return spells;
};

/** Whether `spell` is the rain in `told`, from an earlier forecast that may have been a bit out. */
const isSame = (spell, told) => {
  if (Math.abs(spell.startsAt - told.startsAt) <= MOVED_MS) return true;
  return isSoonAfter(spell.startsAt, told.endsAt) && spell.endsAt >= told.startsAt;
};

/**
 * Finds the rain to say something about. `told` is the last spell the user knew about, or `null`.
 * Gives the new `told`, and `alert` if it's time for one. Rain that has started isn't news.
 */
export const findAlert = (spells, told, { now, hoursBefore }) => {
  const known = told && spells.find((spell) => isSame(spell, told));
  const isDue = (spell) =>
    spell !== known && spell.startsAt > now && spell.startsAt <= now + hoursBefore * HOUR_MS;
  const alert = spells.find(isDue) ?? null;
  const started = spells.find(({ startsAt }) => startsAt <= now);
  // The latest times, as the forecast may move a little at each check.
  return { alert, told: alert ?? known ?? started ?? told };
};
