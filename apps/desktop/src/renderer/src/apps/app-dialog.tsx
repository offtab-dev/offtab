import type { ReactNode } from 'react';
import { Dialog, DialogContent, DialogTitle } from '../components/ui/dialog';

interface AppDialogFrameProps {
  readonly title: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
  /** Buttons along the bottom. */
  readonly actions: ReactNode;
}

/** The layout every dialog on Manage apps shares. */
export const AppDialogFrame = ({ title, onClose, children, actions }: AppDialogFrameProps) => (
  <Dialog
    open
    onOpenChange={(isOpen) => {
      if (!isOpen) onClose();
    }}
  >
    <DialogContent className="flex max-h-[calc(100%-128px)] flex-col">
      <DialogTitle className="m-0 px-5 pt-4 text-[15px] font-semibold">{title}</DialogTitle>
      <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-5 py-3">{children}</div>
      <div className="flex justify-end gap-2 border-t border-line px-5 py-3">{actions}</div>
    </DialogContent>
  </Dialog>
);
