import { createButton, createElement } from './elements.js';
import { loadFont } from './font.js';

/** These match `configSchema` in `app.json`, which has the defaults. */
const NUMBERS = [
  { key: 'focusMinutes', label: 'Focus, in minutes', max: 120 },
  { key: 'shortBreakMinutes', label: 'Short break, in minutes', max: 60 },
  { key: 'longBreakMinutes', label: 'Long break, in minutes', max: 60 },
  { key: 'sessionsBeforeLongBreak', label: 'Focus sessions before a long break', max: 8 },
];

const createField = (label, input) => createElement('label', { className: 'field' }, label, input);

const createNumberField = ({ key, label, max }, settings, onChange) => {
  const range = { type: 'number', required: true, min: 1, max };
  const input = createElement('input', { ...range, value: settings[key] });
  input.addEventListener('change', () => {
    if (input.reportValidity()) onChange({ [key]: input.valueAsNumber });
  });
  return createField(label, input);
};

const createStartsBreaksField = ({ startsBreaks }, onChange) => {
  const input = createElement('input', { type: 'checkbox', checked: startsBreaks });
  input.addEventListener('change', () => {
    onChange({ startsBreaks: input.checked });
  });
  return createField('Start breaks automatically', input);
};

export const mount = async (element, context) => {
  await loadFont();
  let settings = await context.getAppConfig();
  const problem = createElement('p', { className: 'problem', role: 'alert' });

  /** The backend reads them each time it needs them. */
  const change = async (changes) => {
    settings = { ...settings, ...changes };
    try {
      await context.setAppConfig(settings);
      problem.textContent = '';
    } catch (error) {
      problem.textContent = error.message;
    }
  };
  const onChange = (changes) => void change(changes);

  const fields = createElement(
    'div',
    { className: 'fields' },
    ...NUMBERS.map((number) => createNumberField(number, settings, onChange)),
    createStartsBreaksField(settings, onChange),
  );
  const title = createElement('h1', { textContent: 'Settings' });
  const back = createButton({ className: 'link', textContent: 'Back' }, () => {
    context.navigate('/');
  });
  const top = createElement('header', {}, title, back);
  element.append(createElement('div', { className: 'page' }, top, fields, problem));
};
