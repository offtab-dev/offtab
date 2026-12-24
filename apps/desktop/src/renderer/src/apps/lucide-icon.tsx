import { icons, LayoutGrid } from 'lucide-react';

const isIconName = (name: string): name is keyof typeof icons => Object.hasOwn(icons, name);

interface LucideIconProps {
  readonly name: string;
  readonly size: number;
}

/** Any Lucide icon by name. Load it with `lazy`, because it holds every icon. */
export const LucideIcon = ({ name, size }: LucideIconProps) => {
  const Icon = isIconName(name) ? icons[name] : LayoutGrid;
  return <Icon size={size} aria-hidden="true" />;
};
