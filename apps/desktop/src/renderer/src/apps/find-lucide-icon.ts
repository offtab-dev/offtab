import * as lucide from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const icons = new Set<unknown>(Object.values(lucide.icons));

const isIcon = (value: unknown): value is LucideIcon => icons.has(value);

/**
 * An icon by name, or a plain one. `icons` only has current names, so this looks in the whole
 * package, which keeps the old names of renamed icons. It holds every icon: load it with `lazy`.
 */
export const findLucideIcon = (name: string): LucideIcon => {
  const icon = (lucide as Readonly<Record<string, unknown>>)[name];
  return isIcon(icon) ? icon : lucide.LayoutGrid;
};
