/** The "lifted tab" mark: an accent tab resting on a bar. */
export const Logo = ({ size = 18 }: { readonly size?: number }) => {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4.5 14 6.6 6.6A2.2 2.2 0 0 1 8.7 5h6.6a2.2 2.2 0 0 1 2.1 1.6L19.5 14z"
        className="fill-accent"
      />
      <rect x="2" y="17" width="20" height="2.6" rx="1.3" className="fill-text" />
    </svg>
  );
};
