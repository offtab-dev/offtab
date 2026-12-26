import { useEffect, useState } from 'react';
import type { AppApproval } from '../../../shared/app-approval';
import type { AppSummary } from '../../../shared/app-summary';

/** What an app may do. `undefined` until it's read, or while its `app.json` can't be used. */
export const useApproval = (app: AppSummary): AppApproval | undefined => {
  const [approval, setApproval] = useState<AppApproval>();
  const canRead = app.isEnabled || app.problems.length === 0;

  // `app` is new each time the list of apps is fetched, so this keeps up with edits to app.json.
  useEffect(() => {
    let isCurrent = true;
    const load = async (name: string): Promise<void> => {
      try {
        const loaded = await window.offtab.invoke('apps.getApproval', { name });
        if (isCurrent) setApproval(loaded);
      } catch {
        // It broke since the list was fetched. The next list says why.
      }
    };
    if (app.name !== null && canRead) void load(app.name);
    return () => {
      isCurrent = false;
    };
  }, [app, canRead]);

  return canRead ? approval : undefined;
};
