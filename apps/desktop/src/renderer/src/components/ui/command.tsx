import { Command as CommandPrimitive } from 'cmdk';
import { Search } from 'lucide-react';
import type { ComponentProps } from 'react';

/** Fuzzy-filtered list with arrow-key navigation. */
export const Command = (props: ComponentProps<typeof CommandPrimitive>) => (
  <CommandPrimitive className="flex flex-col" {...props} />
);

export const CommandInput = (props: ComponentProps<typeof CommandPrimitive.Input>) => (
  <div className="m-3 mb-1 flex h-12 shrink-0 items-center gap-3 rounded-md bg-hover px-3.5">
    <Search size={16} aria-hidden="true" className="shrink-0 text-muted" />
    <CommandPrimitive.Input
      className="min-w-0 flex-1 bg-transparent text-base text-text outline-none placeholder:text-muted"
      {...props}
    />
    <kbd className="font-mono text-[12px] text-muted">Esc</kbd>
  </div>
);

export const CommandList = (props: ComponentProps<typeof CommandPrimitive.List>) => (
  <CommandPrimitive.List className="max-h-90 overflow-y-auto px-3 pb-3" {...props} />
);

export const CommandEmpty = (props: ComponentProps<typeof CommandPrimitive.Empty>) => (
  <CommandPrimitive.Empty className="px-2.5 py-6 text-center text-muted" {...props} />
);

export const CommandGroup = (props: ComponentProps<typeof CommandPrimitive.Group>) => (
  <CommandPrimitive.Group
    className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted"
    {...props}
  />
);

export const CommandItem = (props: ComponentProps<typeof CommandPrimitive.Item>) => (
  <CommandPrimitive.Item
    className="flex h-row cursor-default items-center gap-2.5 rounded-md px-2 font-semibold data-[selected=true]:bg-hover"
    {...props}
  />
);
