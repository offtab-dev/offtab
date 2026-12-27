import { usePortalContainer } from '@offtab/app-sdk';
import * as Menu from '@radix-ui/react-dropdown-menu';
import { COLOUR_CLASSES, COLOUR_NAMES } from './colour-classes.ts';
import { COLOURS } from './notes.ts';
import type { Colour } from './notes.ts';

const ITEM =
  'flex cursor-pointer items-center gap-2.5 rounded-md px-3 py-1.5 outline-none data-highlighted:bg-ink data-highlighted:text-cream';

interface NoteMenuProps {
  readonly colour: Colour;
  readonly onChange: (changes: { readonly colour: Colour }) => void;
  readonly onDelete: () => void;
}

const ColourItem = ({ colour }: { readonly colour: Colour }) => (
  <Menu.RadioItem value={colour} className={ITEM}>
    <span className={`size-4 rounded-full border border-black/40 ${COLOUR_CLASSES[colour]}`} />
    <span className="flex-1">{COLOUR_NAMES[colour]}</span>
    <Menu.ItemIndicator>✓</Menu.ItemIndicator>
  </Menu.RadioItem>
);

export const NoteMenu = ({ colour, onChange, onDelete }: NoteMenuProps) => (
  <Menu.Root>
    <Menu.Trigger
      aria-label="Note menu"
      className="absolute top-1 right-1 size-7 cursor-pointer rounded-md font-sans leading-none text-ink/70 focus-ring hover:bg-black/10"
    >
      ⋯
    </Menu.Trigger>
    {/* In the page's body, the app's styles wouldn't reach it. */}
    <Menu.Portal container={usePortalContainer()}>
      <Menu.Content
        align="end"
        className="z-10 w-40 rounded-lg bg-cream p-1.5 font-hand text-xl text-ink shadow-lifted"
      >
        <Menu.RadioGroup
          value={colour}
          onValueChange={(value) => {
            onChange({ colour: value as Colour });
          }}
        >
          {COLOURS.map((each) => (
            <ColourItem key={each} colour={each} />
          ))}
        </Menu.RadioGroup>
        <Menu.Separator className="my-1.5 h-px bg-ink/20" />
        <Menu.Item className={ITEM} onSelect={onDelete}>
          Delete
        </Menu.Item>
      </Menu.Content>
    </Menu.Portal>
  </Menu.Root>
);
