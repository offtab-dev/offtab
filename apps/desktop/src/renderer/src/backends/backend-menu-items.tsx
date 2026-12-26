import type { AppSummary } from '../../../shared/app-summary';
import { DropdownMenuItem } from '../components/ui/dropdown-menu';
import { useBackendsStore } from './backends-store';
import { ACTION_LABELS, STATUS_DESCRIPTIONS } from './describe-status';

/** What the user can do with an app's backend now. */
export const BackendMenuItems = ({ app }: { readonly app: AppSummary }) => {
  const status = useBackendsStore((state) => state.statuses[app.name ?? '']);
  const control = useBackendsStore((state) => state.control);
  if (!status) return null;

  return STATUS_DESCRIPTIONS[status].actions.map((action) => (
    <DropdownMenuItem key={action} onSelect={() => void control(app, action)}>
      {ACTION_LABELS[action]} backend
    </DropdownMenuItem>
  ));
};
