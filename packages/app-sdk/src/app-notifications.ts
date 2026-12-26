interface NotificationText {
  readonly title: string;
  readonly body: string;
}

interface OpensLink {
  /** A web page to open in the browser: http or https. */
  readonly link: string;
  readonly route?: never;
}

interface OpensRoute {
  /** One of the app's pages to open, such as `/settings`. */
  readonly route: string;
  readonly link?: never;
}

interface OpensApp {
  readonly link?: never;
  readonly route?: never;
}

/** What to send. Without a `link` or `route`, it opens the app's first page. */
export type NotifyOptions = NotificationText & (OpensLink | OpensRoute | OpensApp);

/** A notification the app has sent. */
export interface AppNotification extends NotificationText {
  readonly id: string;
  readonly link?: string;
  readonly route?: string;
  /** Milliseconds since 1970. */
  readonly createdAt: number;
  readonly isRead: boolean;
}

export interface AppNotifications {
  /** Shows a desktop pop-up and adds it to Offtab's notifications panel. */
  readonly notify: (options: NotifyOptions) => Promise<void>;
  /** The app's own notifications, oldest first. */
  readonly listNotifications: () => Promise<readonly AppNotification[]>;
  /** Marks the app's notifications read: the ones with these ids, or all of them. */
  readonly ackNotifications: (ids?: readonly string[]) => Promise<void>;
  /** Calls `listener` for each new notification from the app. Returns a function that stops it. */
  readonly onNotification: (listener: (notification: AppNotification) => void) => () => void;
}
