import { contextBridge } from 'electron';

const offtab = {
  platform: process.platform,
} as const;

export type OfftabApi = typeof offtab;

contextBridge.exposeInMainWorld('offtab', offtab);
