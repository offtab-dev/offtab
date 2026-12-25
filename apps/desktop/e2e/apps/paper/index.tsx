import { loadFonts, usePortalContainer } from '@offtab/app-sdk';
import * as Menu from '@radix-ui/react-dropdown-menu';
import { useState } from 'react';
import './index.css';

const FONT = new URL(/* @vite-ignore */ 'font.woff2', import.meta.url).href;
await loadFonts([{ family: 'Paper Mono', src: FONT, weight: '100 800' }]);

const ColourMenu = ({ onPick }: { readonly onPick: (colour: string) => void }) => (
  <Menu.Root>
    <Menu.Trigger>Colour</Menu.Trigger>
    <Menu.Portal container={usePortalContainer()}>
      <Menu.Content className="bg-paper p-[7px]">
        {['Pink', 'Blue', 'Green'].map((colour) => (
          <Menu.Item
            key={colour}
            onSelect={() => {
              onPick(colour);
            }}
          >
            {colour}
          </Menu.Item>
        ))}
      </Menu.Content>
    </Menu.Portal>
  </Menu.Root>
);

const PaperPage = () => {
  const [text, setText] = useState('');
  const [colour, setColour] = useState('Yellow');

  return (
    <div className="h-full bg-paper">
      <h1>
        {colour} note: {text}
      </h1>
      <input
        aria-label="Note"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setText('');
        }}
      />
      <ColourMenu onPick={setColour} />
      <p className="w-fit translate-x-2 border-2 shadow-lg">Card</p>
      <span className="font-note">iiiii</span>
      <span className="font-note">WWWWW</span>
    </div>
  );
};

export default PaperPage;
