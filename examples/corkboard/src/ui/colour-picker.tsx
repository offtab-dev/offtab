import { COLOUR_CLASSES, COLOUR_NAMES } from './colour-classes.ts';
import { COLOURS } from './notes.ts';
import type { Colour } from './notes.ts';

interface ColourPickerProps {
  readonly label: string;
  readonly colour: Colour;
  readonly onPick: (colour: Colour) => void;
}

/** Radio buttons, so the arrow keys work. */
export const ColourPicker = ({ label, colour, onPick }: ColourPickerProps) => (
  <div role="radiogroup" aria-label={label} className="flex gap-2">
    {COLOURS.map((each) => (
      <input
        key={each}
        type="radio"
        name={label}
        aria-label={COLOUR_NAMES[each]}
        checked={each === colour}
        onChange={() => {
          onPick(each);
        }}
        className={`size-6 cursor-pointer appearance-none rounded-full border-2 border-black/40 outline-offset-2 outline-ink checked:outline-2 focus-visible:outline-4 ${COLOUR_CLASSES[each]}`}
      />
    ))}
  </div>
);
