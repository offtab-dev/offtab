import type { StaticImageData } from 'next/image';

interface ScreenshotProps {
  readonly image: StaticImageData;
  readonly alt: string;
  /** For pictures below the first screen. */
  readonly isLazy?: boolean;
}

/** A picture of Offtab. Its size is set, so the page doesn't jump as it loads. */
export const Screenshot = ({ image, alt, isLazy = false }: ScreenshotProps) => (
  <img
    className="h-auto max-w-full rounded-lg border border-line"
    src={image.src}
    width={image.width}
    height={image.height}
    loading={isLazy ? 'lazy' : 'eager'}
    alt={alt}
  />
);
