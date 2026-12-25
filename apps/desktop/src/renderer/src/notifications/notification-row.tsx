import { Check, ExternalLink } from 'lucide-react';
import type { Notification } from '../../../shared/notification';
import { IconButton } from '../shell/icon-button';
import { formatSentTime } from './format-sent-time';

const ICON_SIZE = 14;
const LINK_ICON_SIZE = 12;

interface NotificationRowProps {
  readonly notification: Notification;
  readonly onOpen: () => void;
  readonly onMarkRead: () => void;
}

export const NotificationRow = ({ notification, onOpen, onMarkRead }: NotificationRowProps) => {
  const { title, body, target, createdAt, isRead } = notification;

  return (
    <li className="group relative">
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full flex-col gap-0.5 rounded-md py-1.5 pr-10 pl-6.5 text-left hover:bg-hover"
      >
        {!isRead && (
          <span className="absolute top-3.5 left-2.5 size-2 rounded-full bg-accent">
            <span className="sr-only">Unread</span>
          </span>
        )}
        <span className={`flex items-center gap-1.5 ${isRead ? 'text-muted' : 'font-medium'}`}>
          <span className="line-clamp-2 break-words">{title}</span>
          {target?.kind === 'link' && (
            <ExternalLink size={LINK_ICON_SIZE} aria-hidden="true" className="shrink-0" />
          )}
        </span>
        <span className="line-clamp-3 text-xs break-words whitespace-pre-line text-muted">
          {body}
        </span>
        <span className="text-[11px] text-muted">{formatSentTime(createdAt, new Date())}</span>
      </button>
      {!isRead && (
        <IconButton
          label="Mark read"
          onClick={onMarkRead}
          className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
        >
          <Check size={ICON_SIZE} aria-hidden="true" />
        </IconButton>
      )}
    </li>
  );
};
