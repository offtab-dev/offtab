import { Copy, Minus, Square, X } from 'lucide-react';
import { IconButton } from './icon-button';
import { useIsMaximized } from './use-is-maximized';

/** Minimise, maximise and close, for Windows and Linux. macOS has its own traffic lights. */
export const WindowControls = () => {
  const isMaximized = useIsMaximized();

  return (
    <div className="flex items-center gap-0.5">
      <IconButton label="Minimise" onClick={() => void window.offtab.invoke('window.minimize')}>
        <Minus size={14} aria-hidden="true" />
      </IconButton>
      <IconButton
        label={isMaximized ? 'Restore' : 'Maximise'}
        onClick={() => void window.offtab.invoke('window.toggleMaximize')}
      >
        {isMaximized ? (
          <Copy size={12} aria-hidden="true" className="-scale-x-100" />
        ) : (
          <Square size={12} aria-hidden="true" />
        )}
      </IconButton>
      <IconButton
        label="Close"
        onClick={() => void window.offtab.invoke('window.close')}
        className="hover:text-danger"
      >
        <X size={14} aria-hidden="true" />
      </IconButton>
    </div>
  );
};
