import { createClock } from './clock.js';
import { loadFont } from './font.js';
import { changeTimer, getTimer } from './timer-api.js';
import { createTimerView } from './timer-view.js';

/** Offtab calls this when the page opens, and calls what it returns when the page closes. */
export const mount = async (element, context) => {
  await loadFont();
  const view = createTimerView({
    onAction: (action) => void clock.load(() => changeTimer(action)),
    onOpenSettings: () => {
      context.navigate('/settings');
    },
  });
  const clock = createClock(view);
  element.append(view.element);
  void clock.load(getTimer);
  return clock.stop;
};
