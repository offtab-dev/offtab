import { createElement } from 'react';
import { findLucideIcon } from './find-lucide-icon';

interface LucideIconProps {
  readonly name: string;
  readonly size: number;
}

/** Any Lucide icon by name. Load it with `lazy`, because it holds every icon. */
export const LucideIcon = ({ name, size }: LucideIconProps) =>
  createElement(findLucideIcon(name), { size, 'aria-hidden': true });
