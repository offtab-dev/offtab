import type { AppApproval } from '../../../shared/app-approval';
import { HOOK_NAMES } from '../../../shared/hook-names';
import { describePermissions } from './describe-permissions';

const HOOK_LABELS = {
  onInstall: 'When installed',
  onUpdate: 'When updated',
  onEnable: 'When turned on',
  onDisable: 'When turned off',
  onUninstall: 'When removed',
} as const;

/** Until Offtab checks the rest too. */
export const ENFORCEMENT_NOTE = 'So far, Offtab only enforces running in the background.';

export const Permissions = ({ permissions }: Pick<AppApproval, 'permissions'>) => {
  const descriptions = describePermissions(permissions);
  return (
    <section>
      <h2 className="m-0 font-semibold">Permissions</h2>
      <p className="mt-0.5 mb-2 text-xs text-muted">
        {descriptions.length === 0 ? 'None.' : ENFORCEMENT_NOTE}
      </p>
      <ul className="m-0 flex list-disc flex-col gap-1 pl-5">
        {descriptions.map(({ label, detail }) => (
          <li key={label} className="wrap-anywhere">
            {label}
            {detail !== undefined && <div className="text-xs text-muted">{detail}</div>}
          </li>
        ))}
      </ul>
    </section>
  );
};

export const Commands = ({ hooks }: Pick<AppApproval, 'hooks'>) => {
  const used = HOOK_NAMES.filter((hook) => hooks[hook] !== undefined);
  return (
    <section>
      <h2 className="m-0 font-semibold">Setup commands</h2>
      <p className="mt-0.5 mb-2 text-xs text-muted">
        {used.length === 0 ? 'None.' : 'These have full access to your files.'}
      </p>
      <dl className="m-0 flex flex-col gap-2">
        {used.map((hook) => (
          <div key={hook}>
            <dt className="text-xs text-muted">{HOOK_LABELS[hook]}</dt>
            <dd className="m-0 mt-0.5 rounded-md border border-line bg-bg px-2.5 py-1.5 font-mono text-xs wrap-anywhere whitespace-pre-wrap">
              {hooks[hook]}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
};
