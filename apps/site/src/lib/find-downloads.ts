import { z } from 'zod';

const releaseSchema = z.object({
  tag_name: z.string(),
  assets: z.array(z.object({ name: z.string(), browser_download_url: z.url() })),
});

/** How each installer's name ends. The version comes before it. */
const ENDINGS = {
  deb: '-amd64.deb',
  rpm: '-x86_64.rpm',
  appImage: '-x86_64.AppImage',
  macArm: '-arm64.dmg',
  macIntel: '-x64.dmg',
  windows: '-setup.exe',
} as const;

/** The address of each installer. */
export type Downloads = Readonly<Record<keyof typeof ENDINGS, string>>;

/** Finds the installers in GitHub's answer about a release. Fails if one is missing. */
export const findDownloads = (answer: unknown): Downloads => {
  const { tag_name: tag, assets } = releaseSchema.parse(answer);

  const find = (ending: string): string => {
    const asset = assets.find(({ name }) => name.endsWith(ending));
    if (!asset) throw new Error(`${tag} has no file that ends with ${ending}`);
    return asset.browser_download_url;
  };

  return {
    deb: find(ENDINGS.deb),
    rpm: find(ENDINGS.rpm),
    appImage: find(ENDINGS.appImage),
    macArm: find(ENDINGS.macArm),
    macIntel: find(ENDINGS.macIntel),
    windows: find(ENDINGS.windows),
  };
};
