import { describe, expect, it } from 'vitest';
import { fitToScreens } from './window-bounds';

const LAPTOP = { x: 0, y: 0, width: 1920, height: 1080 };
const MONITOR_ON_RIGHT = { x: 1920, y: 0, width: 2560, height: 1440 };

describe('fitToScreens', () => {
  it('keeps bounds that are on a screen', () => {
    const saved = { x: 100, y: 80, width: 1200, height: 800 };
    expect(fitToScreens(saved, [LAPTOP])).toEqual(saved);
  });

  it('keeps bounds on a second screen while it is connected', () => {
    const saved = { x: 2200, y: 100, width: 1200, height: 800 };
    expect(fitToScreens(saved, [LAPTOP, MONITOR_ON_RIGHT])).toEqual(saved);
  });

  it('keeps only the size when that screen is gone', () => {
    const saved = { x: 2200, y: 100, width: 1200, height: 800 };
    expect(fitToScreens(saved, [LAPTOP])).toEqual({ width: 1200, height: 800 });
  });

  it('drops the position when only a sliver of the title area is visible', () => {
    const saved = { x: 1900, y: 100, width: 1200, height: 800 };
    expect(fitToScreens(saved, [LAPTOP])).toEqual({ width: 1200, height: 800 });
  });
});
