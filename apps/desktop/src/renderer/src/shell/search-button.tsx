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
      className={`mb-2 flex h-row shrink-0 items-center gap-2.5 rounded-md border border-line bg-panel text-muted transition-colors hover:bg-hover hover:text-text ${
        isCollapsed ? 'justify-center' : 'px-2.5'
      }`}
    >
      <Search size={15} aria-hidden="true" className="shrink-0" />
      <span className={isCollapsed ? 'sr-only' : 'flex-1 text-left'}>Search</span>
      {!isCollapsed && (
        <kbd className="font-mono text-[11px]">{paletteShortcutLabel(platform)}</kbd>
      )}
    </button>
  );
};
