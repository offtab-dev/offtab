import { expect, it } from 'vitest';
import { findCandidates } from './tailwind-candidates';

it.each([
  [`<p className="flex -mt-2 w-1/2 px-5!">`, ['flex', '-mt-2', 'w-1/2', 'px-5!']],
  [
    `<p className="before:content-['x'] p-[calc(1px+2px)]">`,
    ["before:content-['x']", 'p-[calc(1px+2px)]'],
  ],
  [`['[&>svg]:size-4', 'data-[state=open]:flex']`, ['[&>svg]:size-4', 'data-[state=open]:flex']],
  [`{ flex: isOpen, 'bg-(--mine)': true }`, ['flex', 'bg-(--mine)']],
  ['`grid ${isWide ? "gap-2" : `gap-1.5`}`', ['grid', 'gap-2', 'gap-1.5']],
  [`[&_[data-x]]:hidden`, ['[&_[data-x]]:hidden']],
])('finds the classes in %s', (code, classes) => {
  expect([...findCandidates(code)]).toEqual(expect.arrayContaining(classes));
});
