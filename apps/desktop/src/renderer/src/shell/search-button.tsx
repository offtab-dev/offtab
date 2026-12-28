import { Search } from 'lucide-react';
import { usePaletteStore } from '../palette/palette-store';
import { paletteShortcutLabel } from '../palette/use-palette-shortcut';

interface SearchButtonProps {
  readonly platform: string;
  readonly isCollapsed: boolean;
}

/** Opens the command palette. */
export const SearchButton = ({ platform, isCollapsed }: SearchButtonProps) => {
  const setOpen = usePaletteStore((state) => state.setOpen);
  return (
    <button
      type="button"
      onClick={() => {
        setOpen(true);
      }}
      title={isCollapsed ? 'Search' : undefined}
      className={`flex h-row shrink-0 items-center gap-2.5 rounded-md bg-hover font-semibold text-muted transition-colors hover:bg-control-hover hover:text-text ${
        isCollapsed ? 'justify-center' : 'px-2'
      }`}
    >
      <span className="flex w-6 shrink-0 justify-center">
        <Search size={16} aria-hidden="true" />
      </span>
      <span className={isCollapsed ? 'sr-only' : 'flex-1 text-left'}>Search</span>
      {!isCollapsed && (
        <kbd className="font-mono text-[12px] font-normal">{paletteShortcutLabel(platform)}</kbd>
      )}
    </button>
  );
};
