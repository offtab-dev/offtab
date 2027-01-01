const VARIANTS = {
  primary: 'bg-accent font-bold text-on-accent hover:brightness-110',
  secondary: 'bg-control font-semibold hover:bg-control-hover',
  danger: 'bg-control font-semibold text-danger hover:bg-control-hover',
} as const;

export type ButtonVariant = keyof typeof VARIANTS;

/** How a button looks, without its size. Offtab's site uses it for links. */
export const buttonStyle = (variant: ButtonVariant): string =>
  `inline-flex shrink-0 items-center gap-2 rounded-md transition ${VARIANTS[variant]}`;
