import { useNavigate } from '@offtab/app-sdk';
import { ColourPicker } from './colour-picker.tsx';
import { loadFont } from './font.ts';
import './index.css';
import { useSettings } from './use-settings.ts';

await loadFont();

const Header = () => {
  const navigate = useNavigate();
  return (
    <header className="mb-3 flex items-center justify-between gap-4">
      <h1 className="text-3xl">Settings</h1>
      <button
        type="button"
        onClick={() => {
          navigate('/');
        }}
        className="cursor-pointer rounded-lg px-2 py-0.5 underline focus-ring"
      >
        Back
      </button>
    </header>
  );
};

const SettingsPage = () => {
  const { settings, changeSettings } = useSettings();
  return (
    <div className="h-full bg-frame p-3.5 font-hand text-xl text-ink">
      <div className="size-full overflow-y-auto rounded-md p-8 cork">
        {settings && (
          <div className="max-w-110 bg-cream px-7 py-6 shadow-note">
            <Header />
            <div className="flex items-center justify-between gap-4 py-2.5">
              Colour for new notes
              <ColourPicker
                label="Colour for new notes"
                colour={settings.colour}
                onPick={(colour) => void changeSettings({ colour })}
              />
            </div>
            <label className="flex items-center justify-between gap-4 py-2.5">
              Tilt new notes
              <input
                type="checkbox"
                checked={settings.isTilted}
                onChange={(event) => void changeSettings({ isTilted: event.target.checked })}
                className="size-6 accent-frame focus-ring"
              />
            </label>
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsPage;
