import { getTimer } from './timer-api.js';

const MS_PER_SECOND = 1000;
const RETRY_MS = 2000;

/**
 * Keeps `view` up to date. The backend keeps the timer, and this only counts down to the end it
 * gave. `load` shows what `ask` gets from the backend.
 */
export const createClock = (view) => {
  let isStopped = false;
  let timer;
  let timeout;

  const loadIn = (delay) => {
    timeout = setTimeout(() => void load(getTimer), delay);
  };

  const countDown = () => {
    const isRunning = timer.state === 'running';
    const msLeft = isRunning ? Math.max(0, timer.endsAt - Date.now()) : timer.msLeft;
    view.showTime(msLeft, timer.lengthMs);
    if (!isRunning) return;
    if (msLeft === 0) {
      loadIn(0);
      return;
    }
    timeout = setTimeout(countDown, msLeft % MS_PER_SECOND || MS_PER_SECOND);
  };

  const load = async (ask) => {
    let problem = '';
    try {
      timer = await ask();
      view.show(timer);
    } catch (error) {
      // Such as while the backend is starting.
      problem = error.message;
    }
    view.showProblem(problem);
    clearTimeout(timeout);
    if (isStopped) return;
    if (problem === '') countDown();
    else loadIn(RETRY_MS);
  };

  const stop = () => {
    isStopped = true;
    clearTimeout(timeout);
  };
  return { load, stop };
};
