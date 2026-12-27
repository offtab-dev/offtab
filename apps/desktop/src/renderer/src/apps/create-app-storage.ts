import type { AppSecrets, AppStorage } from '@offtab/app-sdk';
import type { IpcRequest } from '../../../shared/ipc-contract';

type Json = IpcRequest<'storage.setData'>['value'];

/** What a backend's client would send: fields without a value go, and dates become text. */
const toJson = (value: unknown): Json => {
  const text = JSON.stringify(value) as string | undefined;
  if (text === undefined) throw new TypeError("That value can't be saved, because it isn't JSON.");
  return JSON.parse(text) as Json;
};

/** The SDK's calls for one app's settings, data and secrets. */
export const createAppStorage = (name: string): AppStorage & AppSecrets => {
  const { invoke } = window.offtab;
  return {
    getAppConfig: () => invoke('storage.getConfig', { name }),
    setAppConfig: async (config) => {
      const fields = toJson(config) as Record<string, Json>;
      await invoke('storage.setConfig', { name, config: fields });
    },
    getData: (key) => invoke('storage.getData', { name, key }),
    setData: async (key, value) => {
      await invoke('storage.setData', { name, key, value: toJson(value) });
    },
    deleteData: async (key) => {
      await invoke('storage.deleteData', { name, key });
    },
    hasSecret: (key) => invoke('secrets.has', { name, key }),
    setSecret: async (key, value) => {
      await invoke('secrets.set', { name, key, value });
    },
    deleteSecret: async (key) => {
      await invoke('secrets.delete', { name, key });
    },
  };
};
