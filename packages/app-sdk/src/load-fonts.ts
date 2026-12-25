export interface AppFont {
  /** The name to use in CSS. Pick one that Offtab and other apps won't use. */
  readonly family: string;
  /** The font file's full URL. */
  readonly src: string;
  /** Such as `700`, or `100 900` for a variable font. */
  readonly weight?: string;
  readonly style?: string;
}

const loading = new Map<string, Promise<void>>();

const loadFont = async ({ family, src, weight, style }: AppFont): Promise<void> => {
  const face = new FontFace(family, `url(${JSON.stringify(src)})`, {
    weight: weight ?? 'normal',
    style: style ?? 'normal',
  });
  try {
    document.fonts.add(await face.load());
  } catch (cause) {
    throw new Error(`The font "${family}" couldn't be loaded from ${src}`, { cause });
  }
};

/**
 * Loads fonts from the app's files. An isolated app needs this, because `@font-face` does nothing
 * there. Each font loads once, however often a page asks.
 */
export const loadFonts = async (fonts: readonly AppFont[]): Promise<void> => {
  const load = async (font: AppFont): Promise<void> => {
    const key = JSON.stringify([font.family, font.src, font.weight, font.style]);
    const promise = loading.get(key) ?? loadFont(font);
    loading.set(key, promise);
    try {
      await promise;
    } catch (error) {
      loading.delete(key); // So the page can try again.
      throw error;
    }
  };
  await Promise.all(fonts.map(load));
};
