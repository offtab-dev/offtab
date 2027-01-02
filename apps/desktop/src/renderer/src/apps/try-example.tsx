interface TryExampleProps {
  readonly className?: string;
  readonly onClick: () => void;
}

export const TryExample = ({ className = '', onClick }: TryExampleProps) => (
  <p className={`m-0 text-xs text-muted ${className}`}>
    Stuck for ideas?{' '}
    <button type="button" className="text-accent-text hover:underline" onClick={onClick}>
      Try an example
    </button>
  </p>
);
