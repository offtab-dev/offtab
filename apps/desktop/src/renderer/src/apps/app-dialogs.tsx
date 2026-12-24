import { useAppSwitchStore } from './app-switch-store';
import { ProblemDialog } from './problem-dialog';
import { ReviewDialog } from './review-dialog';

/** The dialogs that turning an app on or off can open, from any page. */
export const AppDialogs = () => {
  const dialog = useAppSwitchStore((state) => state.dialog);
  const setDialog = useAppSwitchStore((state) => state.setDialog);
  if (!dialog) return null;

  const close = (): void => {
    setDialog(undefined);
  };
  if (dialog.kind === 'review') {
    return <ReviewDialog app={dialog.app} name={dialog.name} onClose={close} />;
  }
  return <ProblemDialog app={dialog.app} problems={dialog.problems} onClose={close} />;
};
