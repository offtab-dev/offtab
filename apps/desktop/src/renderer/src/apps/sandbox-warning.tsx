import { useEffect, useState } from 'react';
import type { AppGrants } from '../../../shared/app-approval';

const useIsSandboxMissing = (): boolean => {
  const [isMissing, setIsMissing] = useState(false);
  useEffect(() => {
    const load = async (): Promise<void> => {
      const { isAvailable } = await window.offtab.invoke('sandbox.getStatus');
      setIsMissing(!isAvailable);
    };
    void load();
  }, []);
  return isMissing;
};

/** Shown for an app that runs programs, on a computer where Offtab can't hide anything from them. */
export const SandboxWarning = ({ grants }: { readonly grants: AppGrants }) => {
  const isMissing = useIsSandboxMissing();
  const runsPrograms = grants.permissions.backend === true || Object.keys(grants.hooks).length > 0;
  if (!isMissing || !runsPrograms) return null;
  return (
    <p className="m-0 text-xs text-warn">
      Offtab can't hide your saved credentials from this app on this computer.
    </p>
  );
};
