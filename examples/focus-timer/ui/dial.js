import { createElement } from './elements.js';

const SVG = 'http://www.w3.org/2000/svg';
const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const SECONDS_DIGITS = 2;

const createSvg = (tag, attributes, ...children) => {
  const element = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  element.append(...children);
  return element;
};

const createCircle = (className) =>
  // With a `pathLength` of 1, the CSS can use fractions of the circle.
  createSvg('circle', { class: className, pathLength: 1 });

const count = (number, word) => `${number} ${word}${number === 1 ? '' : 's'}`;

/** Each in its own box, as the font's digits have different widths and the time would move about. */
const createCharacters = (time) =>
  Array.from(time, (character) =>
    createElement('span', {
      className: character === ':' ? 'colon' : 'digit',
      textContent: character,
    }),
  );

/** The round dial, with a ring that gets shorter. */
export const createDial = () => {
  const ring = createCircle('ring');
  const digits = createElement('div', { className: 'digits', role: 'timer' });
  const label = createElement('div', { className: 'label' });
  const element = createElement(
    'div',
    { className: 'dial' },
    createSvg('svg', { viewBox: '0 0 300 300', 'aria-hidden': true }, createCircle('track'), ring),
    createElement('div', { className: 'time' }, digits, label),
  );

  const showTime = (msLeft, lengthMs) => {
    const secondsLeft = Math.ceil(msLeft / MS_PER_SECOND);
    const minutes = Math.floor(secondsLeft / SECONDS_PER_MINUTE);
    const seconds = secondsLeft % SECONDS_PER_MINUTE;
    const time = `${minutes}:${String(seconds).padStart(SECONDS_DIGITS, '0')}`;
    digits.replaceChildren(...createCharacters(time));
    digits.ariaLabel = `${count(minutes, 'minute')} ${count(seconds, 'second')} left`;
    ring.style.strokeDashoffset = 1 - msLeft / lengthMs;
  };
  const showLabel = (text) => {
    label.textContent = text;
  };
  return { element, showTime, showLabel };
};
