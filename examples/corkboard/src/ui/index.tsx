import { Board } from './board.tsx';
import { loadFont } from './font.ts';
import './index.css';
import { useNotes } from './use-notes.ts';
import { useSettings } from './use-settings.ts';

await loadFont();

const BoardPage = () => {
  const { notes, saveNotes, hasProblem } = useNotes();
  const { settings } = useSettings();
  return (
    <div className="h-full bg-frame p-3.5 font-hand text-ink">
      {notes && settings && (
        <Board
          notes={notes}
          settings={settings}
          hasProblem={hasProblem}
          onChange={(changed) => void saveNotes(changed)}
        />
      )}
    </div>
  );
};

export default BoardPage;
