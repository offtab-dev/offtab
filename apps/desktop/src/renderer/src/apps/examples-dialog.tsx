import { Button } from '@offtab/app-sdk';
import type { Example } from '../../../shared/examples';
import { AppDialogFrame } from './app-dialog';
import { AppGlyph } from './app-glyph';
import { useExamples } from './use-examples';

interface ExampleRowProps {
  readonly example: Example;
  readonly isAdded: boolean;
  readonly onAdd: () => void;
}

const ExampleRow = ({ example, isAdded, onAdd }: ExampleRowProps) => (
  <li className="flex items-center gap-3 py-2.5">
    <AppGlyph icon={example.icon} color={example.color} size="large" />
    <div className="min-w-0 flex-1">
      <h3 className="m-0 text-[length:inherit] font-semibold">{example.displayName}</h3>
      <p className="mt-0.5 mb-0 text-xs text-muted">{example.description}</p>
    </div>
    {/* Not `disabled`, which would lose the keyboard's place in the list. */}
    <Button aria-disabled={isAdded} className="aria-disabled:opacity-60" onClick={onAdd}>
      {isAdded ? 'Added' : 'Add'}
      <span className="sr-only"> {example.displayName}</span>
    </Button>
  </li>
);

/** Lists the example apps, to copy into the apps folder. */
export const ExamplesDialog = ({ onClose }: { readonly onClose: () => void }) => {
  const { examples, problem, isAdded, add } = useExamples();

  return (
    <AppDialogFrame
      title="Examples"
      onClose={onClose}
      actions={
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <ul className="m-0 flex list-none flex-col p-0">
        {examples.map((example) => (
          <ExampleRow
            key={example.name}
            example={example}
            isAdded={isAdded(example.name)}
            onAdd={() => void add(example.name)}
          />
        ))}
      </ul>
      {problem !== undefined && (
        <p role="alert" className="m-0 text-danger">
          {problem}
        </p>
      )}
    </AppDialogFrame>
  );
};
