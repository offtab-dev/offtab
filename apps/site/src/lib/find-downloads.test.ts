import { expect, it } from 'vitest';
import { findDownloads } from './find-downloads';

const FOLDER = 'https://github.com/offtab-dev/offtab/releases/download/v1.2.0';
const NAMES = [
  'latest.yml',
  'Offtab-1.2.0-amd64.deb',
  'Offtab-1.2.0-arm64.dmg.blockmap',
  'Offtab-1.2.0-arm64.dmg',
  'Offtab-1.2.0-arm64.zip',
  'Offtab-1.2.0-setup.exe',
  'Offtab-1.2.0-x64.dmg',
  'Offtab-1.2.0-x86_64.AppImage',
  'Offtab-1.2.0-x86_64.rpm',
];

const releaseWith = (names: readonly string[]) => ({
  tag_name: 'v1.2.0',
  assets: names.map((name) => ({ name, browser_download_url: `${FOLDER}/${name}` })),
});

it('finds the installer for each system', () => {
  expect(findDownloads(releaseWith(NAMES))).toEqual({
    deb: `${FOLDER}/Offtab-1.2.0-amd64.deb`,
    rpm: `${FOLDER}/Offtab-1.2.0-x86_64.rpm`,
    appImage: `${FOLDER}/Offtab-1.2.0-x86_64.AppImage`,
    macArm: `${FOLDER}/Offtab-1.2.0-arm64.dmg`,
    macIntel: `${FOLDER}/Offtab-1.2.0-x64.dmg`,
    windows: `${FOLDER}/Offtab-1.2.0-setup.exe`,
  });
});

it('fails when an installer is missing', () => {
  const names = NAMES.filter((name) => !name.endsWith('.exe'));
  expect(() => findDownloads(releaseWith(names))).toThrow(
    'v1.2.0 has no file that ends with -setup.exe',
  );
});
