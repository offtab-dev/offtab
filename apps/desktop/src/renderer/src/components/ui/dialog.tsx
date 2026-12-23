import * as DialogPrimitive from '@radix-ui/react-dialog';
import type { ComponentProps } from 'react';

export const Dialog = DialogPrimitive.Root;

/** Visually hidden, but names the dialog for screen readers. */
export const DialogTitle = (props: ComponentProps<typeof DialogPrimitive.Title>) => (
  <DialogPrimitive.Title className="sr-only" {...props} />
);

/** A panel near the top of the window, over a shade. Esc or a click outside closes it. */
export const DialogContent = ({
  className = '',
  children,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content>) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className="fixed inset-0 bg-shade" />
    <DialogPrimitive.Content
      aria-describedby={undefined}
      className={`fixed top-24 left-1/2 w-140 max-w-[calc(100%-32px)] -translate-x-1/2 overflow-hidden rounded-lg border border-line bg-panel shadow-[0_20px_48px_var(--offtab-color-shade)] ${className}`}
      {...props}
    >
      {children}
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
);
