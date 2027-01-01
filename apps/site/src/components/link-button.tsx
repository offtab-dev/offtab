import { buttonStyle } from '@offtab/app-sdk/components/button-style.ts';
import type { ButtonVariant } from '@offtab/app-sdk/components/button-style.ts';
import type { ReactNode } from 'react';

interface LinkButtonProps {
  readonly href: string;
  /** `primary` if left out. */
  readonly variant?: ButtonVariant;
  readonly children: ReactNode;
}

/** A link that looks like the app's `Button`, but larger. */
export const LinkButton = ({ href, variant = 'primary', children }: LinkButtonProps) => (
  <a href={href} className={`h-12 px-5 ${buttonStyle(variant)}`}>
    {children}
  </a>
);
