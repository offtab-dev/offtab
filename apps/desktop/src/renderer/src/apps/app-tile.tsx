import type { AppSummary } from '../../../shared/app-summary';
import { Switch } from '../components/ui/switch';
import { AppGlyph } from './app-glyph';

const ICON_SIZE = 18;

interface AppTileProps {
  readonly app: AppSummary;
  readonly isBusy: boolean;
  readonly onSwitch: (isOn: boolean) => void;
  readonly onShowProblems: () => void;
}

export const AppTile = ({ app, isBusy, onSwitch, onShowProblems }: AppTileProps) => {
  const hasProblems = app.problems.length > 0;

  return (
    <li
      aria-busy={isBusy}
      className={`relative flex items-start gap-2.5 rounded-lg border border-line bg-panel p-3.5 ${
        hasProblems ? 'hover:bg-hover' : ''
      }`}
    >
      <div className="flex size-8.5 shrink-0 items-center justify-center rounded-lg bg-accent-bg text-accent-text">
        <AppGlyph name={app.icon} size={ICON_SIZE} />
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="m-0 truncate text-[length:inherit] font-semibold">
          {hasProblems ? (
            // The button covers the whole tile.
            <button type="button" onClick={onShowProblems} className="after:absolute after:inset-0">
              {app.displayName}
            </button>
          ) : (
            app.displayName
          )}{' '}
          <span className="text-xs font-normal text-muted">{app.version}</span>
        </h2>
        <p className="mt-0.5 mb-1 line-clamp-2 text-xs text-muted">{app.description}</p>
        <p title={app.location} className="m-0 truncate font-mono text-[11px] text-muted">
          {app.location}
        </p>
      </div>
      <Switch
        label={`Enable ${app.displayName}`}
        isOn={app.state === 'enabled'}
        isDisabled={hasProblems || isBusy}
        onChange={onSwitch}
      />
    </li>
  );
};
