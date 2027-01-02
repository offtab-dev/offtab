import { expect, it, vi } from 'vitest';
import { findTowns, nameTown, readTowns } from './find-towns.ts';

const LIVERPOOL = {
  name: 'Liverpool',
  latitude: 53.41,
  longitude: -2.98,
  feature_code: 'PPL',
  admin1: 'England',
  admin2: 'Liverpool',
  country: 'United Kingdom',
};

it('gives each town with its region and country', () => {
  const [town] = readTowns({ results: [LIVERPOOL] });
  expect(town).toEqual({
    name: 'Liverpool',
    area: 'England, United Kingdom',
    latitude: 53.41,
    longitude: -2.98,
  });
});

it('adds the district when two would look the same', () => {
  const newport = { ...LIVERPOOL, name: 'Newport', admin1: 'Wales' };
  const results = [{ ...newport, admin2: 'Gwent' }, { ...newport, admin2: 'Dyfed' }, LIVERPOOL];
  expect(readTowns({ results }).map(nameTown)).toEqual([
    'Newport, Gwent, Wales, United Kingdom',
    'Newport, Dyfed, Wales, United Kingdom',
    'Liverpool, England, United Kingdom',
  ]);
});

it('leaves out islands, and answers with something missing', () => {
  const island = { ...LIVERPOOL, feature_code: 'ISL' };
  const results = [island, null, { ...LIVERPOOL, latitude: undefined }];
  expect(readTowns({ results })).toEqual([]);
  expect(readTowns({})).toEqual([]);
});

it('names a town without a region', () => {
  const results = [{ ...LIVERPOOL, name: 'Singapore', admin1: undefined, country: 'Singapore' }];
  expect(readTowns({ results }).map(nameTown)).toEqual(['Singapore, Singapore']);
});

it('asks Open-Meteo, and says if it refuses', async () => {
  const fetch = vi.fn(() => Promise.resolve(Response.json({ results: [LIVERPOOL] })));
  expect(await findTowns(fetch, 'St Helens & co')).toHaveLength(1);
  const [[url]] = fetch.mock.calls as unknown as [[string]];
  expect(new URL(url).searchParams.get('name')).toBe('St Helens & co');

  fetch.mockResolvedValue(new Response('', { status: 429 }));
  await expect(findTowns(fetch, 'Liverpool')).rejects.toThrow('an error (429)');
});
