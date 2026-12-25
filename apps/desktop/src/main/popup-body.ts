const ENTITIES: Readonly<Record<string, string>> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };

/** Linux desktops read the body as markup, which could hide text or add links. Others don't. */
export const popupBody = (body: string, platform: NodeJS.Platform): string =>
  platform === 'linux' ? body.replace(/[&<>]/g, (character) => ENTITIES[character] ?? '') : body;
