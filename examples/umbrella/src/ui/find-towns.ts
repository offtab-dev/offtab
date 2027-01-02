import type { AppNetwork } from '@offtab/app-sdk';

const API = 'https://geocoding-api.open-meteo.com/v1/search';
/** The start of each `feature_code` for a town, city or village. Others are airports and islands. */
const TOWN_CODE = 'PPL';

export interface Town {
  readonly name: string;
  /** Such as `England, United Kingdom`. */
  readonly area: string;
  readonly latitude: number;
  readonly longitude: number;
}

interface Found {
  readonly name: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly feature_code: string;
  /** The region, and the district in it. */
  readonly admin1?: string;
  readonly admin2?: string;
  readonly country?: string;
}

const isFound = (value: unknown): value is Found => {
  const found = value as Partial<Found> | null;
  return (
    typeof found?.name === 'string' &&
    typeof found.latitude === 'number' &&
    typeof found.longitude === 'number' &&
    typeof found.feature_code === 'string'
  );
};

const join = (...parts: (string | undefined)[]): string => parts.filter(Boolean).join(', ');

/** Such as `Liverpool, England, United Kingdom`. */
export const nameTown = ({ name, area }: Pick<Town, 'name' | 'area'>): string => join(name, area);

const areaOf = ({ admin1, country }: Found): string => join(admin1, country);

/** With the district too, if another town has the same name and area. */
const toTown = (found: Found, _index: number, all: readonly Found[]): Town => {
  const { name, latitude, longitude, admin2 } = found;
  const area = areaOf(found);
  const isShared = all.some(
    (other) => other !== found && other.name === name && areaOf(other) === area,
  );
  return { name, area: isShared ? join(admin2, area) : area, latitude, longitude };
};

/** Finds the towns in Open-Meteo's answer. It leaves out `results` when there are none. */
export const readTowns = (answer: unknown): Town[] => {
  const { results = [] } = answer as { results?: unknown[] };
  return results
    .filter(isFound)
    .filter((found) => found.feature_code.startsWith(TOWN_CODE))
    .map(toTown);
};

/** Towns with this name, the likeliest first. */
export const findTowns = async (fetch: AppNetwork['fetch'], name: string): Promise<Town[]> => {
  const query = new URLSearchParams({ name, count: '10', language: 'en' });
  const response = await fetch(`${API}?${query.toString()}`);
  if (!response.ok) {
    throw new Error(`Open-Meteo answered with an error (${String(response.status)}).`);
  }
  return readTowns(await response.json());
};
