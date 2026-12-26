import { useBackendsStore } from './backends-store';
import { STATUS_DESCRIPTIONS } from './describe-status';

const TONE_CLASSES = {
  neutral: 'bg-muted',
  ok: 'bg-ok',
  warn: 'bg-warn',
  danger: 'bg-danger',
} as const;

interface BackendDotProps {
  readonly appName: string;
  readonly className?: string;
}

/** Shows how an app's backend is doing. Nothing for an app without one. */
export const BackendDot = ({ appName, className = '' }: BackendDotProps) => {
  const status = useBackendsStore((state) => state.statuses[appName]);
  if (!status) return null;

  const { label, tone } = STATUS_DESCRIPTIONS[status];
  const text = `Backend ${label.toLowerCase()}`;
  return (
    <span
      title={text}
      className={`size-2 shrink-0 rounded-full ${TONE_CLASSES[tone]} ${className}`}
    >
      <span className="sr-only">{text}</span>
    </span>
  );
};
