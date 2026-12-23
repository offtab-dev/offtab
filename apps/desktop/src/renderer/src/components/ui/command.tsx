import { Command as CommandPrimitive } from 'cmdk';
import { Search } from 'lucide-react';
import type { ComponentProps } from 'react';

/** Fuzzy-filtered list with arrow-key navigation. */
export const Command = (props: ComponentProps<typeof CommandPrimitive>) => (
  <CommandPrimitive className="flex flex-col" {...props} />
);

export const CommandInput = (props: ComponentProps<typeof CommandPrimitive.Input>) => (
  <div className="flex h-11.5 items-center gap-2.5 border-b border-line px-3.5">
    <Search size={16} aria-hidden="true" className="shrink-0 text-muted" />
    <CommandPrimitive.Input
      className="min-w-0 flex-1 bg-transparent text-[14px] text-text outline-none placeholder:text-muted"
      {...props}
    />
    <kbd className="font-mono text-[11px] text-muted">Esc</kbd>
  </div>
);

export const CommandList = (props: ComponentProps<typeof CommandPrimitive.List>) => (
  <CommandPrimitive.List className="max-h-90 overflow-y-auto p-1.5" {...props} />
);

export const CommandEmpty = (props: ComponentProps<typeof CommandPrimitive.Empty>) => (
  <CommandPrimitive.Empty className="px-2.5 py-6 text-center text-muted" {...props} />
);

export const CommandGroup = (props: ComponentProps<typeof CommandPrimitive.Group>) => (
  <CommandPrimitive.Group
    className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-muted [&_[cmdk-group-heading]]:uppercase"
    {...props}
  />
);

export const CommandItem = (props: ComponentProps<typeof CommandPrimitive.Item>) => (
  <CommandPrimitive.Item
    className="flex h-row cursor-default items-center gap-2.5 rounded-md px-2.5 text-muted data-[selected=true]:bg-hover data-[selected=true]:text-text"
    {...props}
  />
);
