import { createDial } from './dial.js';
import { createButton, createElement } from './elements.js';

const SESSIONS = [
  { session: 'focus', name: 'Focus' },
  { session: 'shortBreak', name: 'Short break' },
  { session: 'longBreak', name: 'Long break' },
];
const MAIN_BUTTONS = {
  ready: { text: 'Start', action: 'start' },
  running: { text: 'Pause', action: 'pause' },
  paused: { text: 'Resume', action: 'start' },
};

const createIcon = (name) =>
  createElement('img', { src: new URL(`icons/${name}.svg`, import.meta.url).href, alt: '' });

const createLabel = ({ session, focusDone, sessionsBeforeLongBreak }) => {
  const { name } = SESSIONS.find((each) => each.session === session);
  if (session !== 'focus') return name;
  const number = Math.min(focusDone + 1, sessionsBeforeLongBreak);
  return `${name} · ${number} of ${sessionsBeforeLongBreak}`;
};

const createDots = ({ session, focusDone, sessionsBeforeLongBreak }) =>
  Array.from({ length: sessionsBeforeLongBreak }, (_, index) => {
    if (index < focusDone) return createElement('span', { className: 'done' });
    const isNow = session === 'focus' && index === focusDone;
    return createElement('span', { className: isNow ? 'now' : '' });
  });

const describeToday = ({ sessions, minutes }) => {
  if (sessions === 0) return 'No sessions yet today';
  return `${sessions} ${sessions === 1 ? 'session' : 'sessions'} · ${minutes} min focused today`;
};

/** Which session it is, with buttons for the others. */
const createSessionPicker = (onAction) => {
  const buttons = SESSIONS.map(({ session, name }) =>
    createButton({ textContent: name }, () => {
      onAction(session);
    }),
  );
  const element = createElement(
    'div',
    { className: 'picker', role: 'group', ariaLabel: 'Session' },
    ...buttons,
  );
  const show = ({ session }) => {
    for (const [index, button] of buttons.entries()) {
      button.ariaPressed = String(SESSIONS[index].session === session);
    }
  };
  return { element, show };
};

/** Start or pause, with reset and skip on each side. */
const createControls = (onAction) => {
  let mainAction;
  const reset = createButton({ className: 'round', ariaLabel: 'Reset' }, () => {
    onAction('reset');
  });
  const main = createButton({ className: 'main' }, () => {
    onAction(mainAction);
  });
  const skip = createButton({ className: 'round' }, () => {
    onAction('skip');
  });
  reset.append(createIcon('reset'));
  skip.append(createIcon('skip'));
  const show = ({ session, state }) => {
    const { text, action } = MAIN_BUTTONS[state];
    main.textContent = text;
    mainAction = action;
    skip.ariaLabel = session === 'focus' ? 'Skip to break' : 'Skip to focus';
  };
  return { element: createElement('div', { className: 'controls' }, reset, main, skip), show };
};

/** The page. It only changes the parts that need it, so the keyboard's focus stays where it is. */
export const createTimerView = ({ onAction, onOpenSettings }) => {
  const today = createElement('p', { className: 'today' });
  const picker = createSessionPicker(onAction);
  const dial = createDial();
  const controls = createControls(onAction);
  const dots = createElement('div', { className: 'dots', ariaHidden: 'true' });
  const lengths = createElement('span');
  const settings = createButton({ className: 'link', textContent: 'Settings' }, onOpenSettings);
  const problem = createElement('p', { className: 'problem', role: 'alert' });
  const title = createElement('h1', { textContent: 'Focus Timer' });
  const top = createElement('header', {}, title, today);
  const parts = [picker.element, dial.element, controls.element, dots];
  const center = createElement('div', { className: 'center', hidden: true }, ...parts);
  const foot = createElement('footer', {}, problem, lengths, settings);

  const show = (timer) => {
    const { minutes } = timer;
    center.hidden = false;
    today.textContent = describeToday(timer.today);
    picker.show(timer);
    dial.showLabel(createLabel(timer));
    controls.show(timer);
    dots.replaceChildren(...createDots(timer));
    lengths.textContent = SESSIONS.map(
      ({ session, name }) => `${name} ${minutes[session]} min · `,
    ).join('');
  };
  const showProblem = (message) => {
    problem.textContent = message;
  };
  const element = createElement('div', { className: 'page' }, top, center, foot);
  return { element, show, showTime: dial.showTime, showProblem };
};
