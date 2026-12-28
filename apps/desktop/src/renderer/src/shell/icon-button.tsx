import type { ReactNode } from 'react';

interface IconButtonProps {
  /** Read by screen readers and shown as the tooltip. */
  readonly label: string;
  readonly onClick: () => void;
  readonly className?: string;
  readonly children: ReactNode;
}

export const IconButton = ({ label, onClick, className = '', children }: IconButtonProps) => {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`no-drag inline-flex size-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-hover hover:text-text ${className}`}
    >
      {children}
    </button>
  );
};
