import * as MenuPrimitive from '@radix-ui/react-dropdown-menu';
import type { ComponentProps } from 'react';

const GAP = 4;

export const DropdownMenu = MenuPrimitive.Root;
export const DropdownMenuTrigger = MenuPrimitive.Trigger;

export const DropdownMenuContent = (props: ComponentProps<typeof MenuPrimitive.Content>) => (
  <MenuPrimitive.Portal>
    <MenuPrimitive.Content
      align="start"
      sideOffset={GAP}
      collisionPadding={GAP}
      className="min-w-44 rounded-md border border-line bg-panel p-1 shadow-[0_8px_24px_var(--offtab-color-shade)]"
      {...props}
    />
  </MenuPrimitive.Portal>
);

export const DropdownMenuItem = (props: ComponentProps<typeof MenuPrimitive.Item>) => (
  <MenuPrimitive.Item
    className="flex h-7.5 cursor-default items-center rounded-sm px-2.5 outline-none select-none data-highlighted:bg-hover"
    {...props}
  />
);
