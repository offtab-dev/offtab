export interface Bounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** How much of the window's title area must be on a screen for saved bounds to be reused. */
const MIN_VISIBLE = 48;

const overlap = (a: Bounds, b: Bounds): { width: number; height: number } => {
  return {
    width: Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x),
    height: Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y),
  };
};

/**
 * Returns the saved bounds if the top of the window is still on one of the screens, for
 * example after a monitor was unplugged. Otherwise returns only the saved size, so the window
 * opens centred on the main screen.
 */
export const fitToScreens = (
  saved: Bounds,
  workAreas: readonly Bounds[],
): Bounds | Pick<Bounds, 'width' | 'height'> => {
  const titleArea = { ...saved, height: MIN_VISIBLE };
  const isVisible = workAreas.some((area) => {
    const { width, height } = overlap(titleArea, area);
    return width >= MIN_VISIBLE && height >= MIN_VISIBLE;
  });
  return isVisible ? saved : { width: saved.width, height: saved.height };
};
