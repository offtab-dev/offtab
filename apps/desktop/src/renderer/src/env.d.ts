import type { OfftabApi } from '../../preload';

declare global {
  interface Window {
    offtab: OfftabApi;
  }
}
