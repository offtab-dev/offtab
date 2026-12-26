import { Toggle } from '@offtab/app-sdk';
import { Link } from 'react-router';
import type { AppSummary } from '../../../shared/app-summary';
import { BackendDot } from '../backends/backend-dot';
import { AppGlyph } from './app-glyph';
import { manageAppPath } from './manage-app-path';

const ICON_SIZE = 18;

interface AppTileProps {
  readonly app: AppSummary;
  readonly isBusy: boolean;
  readonly onSwitch: (isOn: boolean) => void;
}

export const AppTile = ({ app, isBusy, onSwitch }: AppTileProps) => (
  <li
    aria-busy={isBusy}
    className="relative flex items-start gap-2.5 rounded-lg border border-line bg-panel p-3.5 hover:bg-hover"
  >
    <div className="flex size-8.5 shrink-0 items-center justify-center rounded-lg bg-accent-bg text-accent-text">
      <AppGlyph name={app.icon} size={ICON_SIZE} />
    </div>
    <div className="min-w-0 flex-1">
      <h2 className="m-0 truncate text-[length:inherit] font-semibold">
        {/* The link covers the whole tile, under the switch. */}
        <Link to={manageAppPath(app.folder)} className="after:absolute after:inset-0">
          {app.displayName}
        </Link>{' '}
        <span className="text-xs font-normal text-muted">{app.version}</span>
      </h2>
      <p className="mt-0.5 mb-1 line-clamp-2 text-xs text-muted">{app.description}</p>
      <p title={app.location} className="m-0 truncate font-mono text-[11px] text-muted">
        {app.location}
      </p>
    </div>
    <div className="relative flex items-center gap-2.5">
      {app.name !== null && <BackendDot appName={app.name} />}
      <Toggle
        label={`Enable ${app.displayName}`}
        isOn={app.isEnabled}
        disabled={app.problems.length > 0 || isBusy}
        onChange={onSwitch}
      />
    </div>
  </li>
);
