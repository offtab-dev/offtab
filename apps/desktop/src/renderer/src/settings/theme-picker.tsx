import type { ThemeChoice } from '../../../shared/theme';
import { THEME_CHOICES } from '../../../shared/theme';
import { useThemeStore } from '../theme/theme-store';

const LABELS: Readonly<Record<ThemeChoice, string>> = {
  dark: 'Dark',
  light: 'Light',
  system: 'System',
};

export const ThemePicker = () => {
  const { choice, choose } = useThemeStore();
  return (
    <div
      role="group"
      aria-label="Theme"
      className="inline-flex gap-0.5 rounded-md bg-control p-0.5"
    >
      {THEME_CHOICES.map((each) => (
        <button
          key={each}
          type="button"
          aria-pressed={each === choice}
          onClick={() => {
            choose(each);
          }}
          className="h-7 rounded-sm px-3 font-semibold text-muted hover:text-text aria-pressed:bg-accent aria-pressed:text-on-accent"
        >
          {LABELS[each]}
        </button>
      ))}
    </div>
  );
};
