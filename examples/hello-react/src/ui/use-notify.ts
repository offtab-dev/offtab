import { useNotifications } from '@offtab/app-sdk';
import type { NotifyOptions } from '@offtab/app-sdk';

const isRefused = (error: unknown): boolean =>
  error instanceof Error && error.message.startsWith('PERMISSION_DENIED');

/** Sends a notification, or does nothing if the user has turned them off. */
export const useNotify = () => {
  const { notify } = useNotifications();
  return async (notification: NotifyOptions): Promise<void> => {
    try {
      await notify(notification);
    } catch (error) {
      // Anything else is a mistake to fix.
      if (!isRefused(error)) throw error;
    }
  };
};
