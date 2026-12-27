import { createDemoSource } from './demo-source.js';
import { createFplSource } from './fpl-source.js';

/**
 * Where Matchday gets its football from. Every source gives the same shapes, so the rest of the app
 * doesn't know which one it's using.
 *
 * @typedef {object} Team
 * @property {number} id Stays the same every season.
 * @property {string} name
 * @property {string} shortName Such as `EVE`.
 *
 * @typedef {object} Goal
 * @property {'home' | 'away'} side Who it counts for.
 * @property {string | null} scorer `null` when the source doesn't know yet.
 * @property {boolean} isOwnGoal
 *
 * @typedef {object} Assist
 * @property {'home' | 'away'} side
 * @property {string | null} player `null` when the source doesn't know yet.
 *
 * @typedef {object} Fixture
 * @property {number} id
 * @property {number | null} gameweek `null` when it has no date yet.
 * @property {string | null} kickOff In ISO 8601, such as `2026-12-26T15:00:00Z`.
 * @property {'scheduled' | 'live' | 'finished'} status
 * @property {number | null} minute From 0 to 90, or `null` before kick-off.
 * @property {Team & { score: number | null }} home
 * @property {Team & { score: number | null }} away
 * @property {Goal[]} goals Can be behind the score, and in any order.
 * @property {Assist[]} assists In any order. The source doesn't say which goal each was for.
 *
 * @typedef {object} Source
 * @property {() => Promise<Team[]>} getTeams
 * @property {(options?: { gameweek?: number }) => Promise<Fixture[]>} getFixtures By kick-off. The
 *   whole season without a gameweek.
 * @property {() => Promise<number>} getCurrentGameweek
 * @property {number} speed How fast its matches are played. 1 is real time.
 */

const SOURCES = { fpl: createFplSource, demo: createDemoSource };

/**
 * @param {'fpl' | 'demo'} name
 * @returns {Source}
 */
export const createSource = (name) => SOURCES[name]();
