import { useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';

interface TabsProps<Name extends string> {
  readonly names: readonly Name[];
  readonly selected: Name;
  readonly onSelect: (name: Name) => void;
  /** The selected tab's content. */
  readonly children: ReactNode;
}

const STEPS: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1 };

/** Tabs that also work with the arrow keys. */
export const Tabs = <Name extends string>(props: TabsProps<Name>) => {
  const { names, selected, onSelect, children } = props;
  const list = useRef<HTMLDivElement>(null);

  const moveWithArrows = ({ key }: KeyboardEvent): void => {
    const step = STEPS[key];
    if (step === undefined) return;
    const index = (names.indexOf(selected) + step + names.length) % names.length;
    const name = names[index];
    if (name === undefined) return;
    onSelect(name);
    list.current?.querySelectorAll('button')[index]?.focus();
  };

  return (
    <>
      <div ref={list} role="tablist" className="flex gap-4.5 border-b border-line">
        {names.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={name === selected}
            tabIndex={name === selected ? 0 : -1}
            className={`-mb-px border-b-2 py-2 ${name === selected ? 'border-accent font-medium' : 'border-transparent text-muted'}`}
            onClick={() => {
              onSelect(name);
            }}
            onKeyDown={moveWithArrows}
          >
            {name}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label={selected} className="flex flex-col gap-5">
        {children}
      </div>
    </>
  );
};
