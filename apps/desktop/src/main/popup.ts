import { nativeImage, Notification } from 'electron';
import type { Logger } from './logger';
import { popupBody } from './popup-body';

export interface Popup {
  readonly title: string;
  readonly body: string;
  /** The full path of a PNG or JPEG. */
  readonly iconPath: string | undefined;
  readonly onClick: () => void;
}

const MAX_KEPT = 100;

/** A pop-up can be clicked long after it appears, but not once it's garbage-collected. */
const kept = new Set<Notification>();

const keep = (notification: Notification): void => {
  kept.add(notification);
  const [oldest] = kept;
  if (oldest && kept.size > MAX_KEPT) kept.delete(oldest);
};

const loadIcon = (path: string | undefined): Electron.NativeImage | undefined => {
  if (path === undefined) return undefined;
  const icon = nativeImage.createFromPath(path);
  return icon.isEmpty() ? undefined : icon;
};

/** Shows a desktop notification, if the system can. */
export const showPopup = ({ title, body, iconPath, onClick }: Popup, logger: Logger): void => {
  if (!Notification.isSupported()) return;
  const icon = loadIcon(iconPath);
  const notification = new Notification({
    title,
    body: popupBody(body, process.platform),
    ...(icon && { icon }),
  });
  notification.on('click', () => {
    kept.delete(notification);
    onClick();
  });
  notification.on('failed', (_event, error) => {
    logger.warn("A pop-up couldn't be shown", { error });
  });
  keep(notification);
  notification.show();
};
