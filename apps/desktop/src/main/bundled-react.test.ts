import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { createBundledReactCheck } from './bundled-react';

const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() };

it('warns once about an app that contains React', async () => {
  const folder = dirname(createRequire(import.meta.url).resolve('react/package.json'));
  const react = await readFile(join(folder, 'cjs', 'react.production.js'));
  const check = createBundledReactCheck(logger);

  check('good', 'index.js', Buffer.from("import { useState } from 'react';"));
  check('notes', 'react.txt', react);
  expect(logger.warn).not.toHaveBeenCalled();

  check('own', 'index.js', react);
  check('own', 'other.js', react);
  expect(logger.warn).toHaveBeenCalledOnce();
});
