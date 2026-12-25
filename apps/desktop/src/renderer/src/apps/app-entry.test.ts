import { memo } from 'react';
import { expect, it } from 'vitest';
import { pickEntry, withRevision } from './app-entry';

const Page = () => null;
const mount = () => undefined;

it('prefers a default component to mount()', () => {
  expect(pickEntry({ default: Page, mount }, null)).toEqual({ kind: 'component', Component: Page });
  expect(pickEntry({ default: memo(Page) }, null).kind).toBe('component');
  expect(pickEntry({ mount }, null)).toEqual({ kind: 'mount', mount });
});

it('uses the export the manifest names before anything else', () => {
  expect(pickEntry({ default: Page, show: mount }, 'show')).toEqual({ kind: 'mount', mount });
});

it('says what is missing', () => {
  expect(() => pickEntry({ default: Page }, 'show')).toThrow('called "show"');
  expect(() => pickEntry({ default: 'text' }, null)).toThrow('needs a React component');
});

it("puts the revision in the folder, even for an app called 'ui'", () => {
  expect(withRevision('offtab://apps/ui/ui/pages/ui/index.js', '1f-0')).toBe(
    'offtab://apps/ui/ui@1f-0/pages/ui/index.js',
  );
});
