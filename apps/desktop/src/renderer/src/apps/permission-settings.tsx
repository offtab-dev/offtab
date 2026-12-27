import { SettingsCard, SettingsRow, SettingsSection, SettingsToggle } from '@offtab/app-sdk';
import type { AppGrants } from '../../../shared/app-approval';
import type { AppSummary } from '../../../shared/app-summary';
import type { PermissionName } from '../../../shared/permissions';
import { messageOf } from '../ipc-error';
import { useAppSwitchStore } from './app-switch-store';
import { ENFORCEMENT_NOTE } from './approval-sections';
import { useAppsStore } from './apps-store';
import { describePermissions } from './describe-permissions';
import type { PermissionDescription } from './describe-permissions';

interface PermissionSettingsProps {
  readonly app: AppSummary;
  readonly grants: AppGrants;
}

const useSetPermission = (app: AppSummary) => {
  const refresh = useAppsStore((state) => state.refresh);
  const setDialog = useAppSwitchStore((state) => state.setDialog);

  return async (permission: PermissionName, isAllowed: boolean): Promise<void> => {
    if (app.name === null) return;
    try {
      await window.offtab.invoke('apps.setPermission', { name: app.name, permission, isAllowed });
      await refresh();
    } catch (error) {
      setDialog({ kind: 'problem', app, problems: [messageOf(error)] });
    }
  };
};

const PermissionRow = ({
  app,
  grants,
  permission: { name, label, detail },
}: PermissionSettingsProps & { readonly permission: PermissionDescription }) => {
  const setPermission = useSetPermission(app);
  // Nothing has been agreed to yet for a new app, so there's nothing to take back.
  if (name === null || app.state === 'new')
    return <SettingsRow label={label} description={detail} />;
  return (
    <SettingsToggle
      label={label}
      description={detail}
      isOn={!grants.revoked.includes(name)}
      onChange={(isAllowed) => void setPermission(name, isAllowed)}
    />
  );
};

/** What an app may do. The user can turn off each one, without turning off the app. */
export const PermissionSettings = ({ app, grants }: PermissionSettingsProps) => {
  const permissions = describePermissions(grants.permissions);
  return (
    <SettingsSection title="Permissions">
      {permissions.length > 0 && (
        <SettingsCard>
          {permissions.map((permission) => (
            <PermissionRow
              key={permission.label}
              app={app}
              grants={grants}
              permission={permission}
            />
          ))}
        </SettingsCard>
      )}
      <p className="m-0 text-xs text-muted">
        {permissions.length === 0 ? 'None.' : ENFORCEMENT_NOTE}
      </p>
    </SettingsSection>
  );
};
