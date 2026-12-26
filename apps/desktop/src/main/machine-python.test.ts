import { expect, it, vi } from 'vitest';
import { createPythonFinder, findPython } from './machine-python';
import { probePython } from './python-probe';
import type { Python, PythonCommand } from './python-probe';

const make = (minor: number, path = `/usr/bin/python3.${String(minor)}`): Python => ({
  path,
  prefix: '/usr',
  version: [3, minor, 1],
  tag: `cpython-3${String(minor)} linux-x86_64`,
  hasPip: true,
});

const find = (found: Readonly<Record<string, Python>>) => {
  const probe = vi.fn(([program]: PythonCommand) => Promise.resolve(found[program]));
  return { probe, result: findPython([['python3'], ['python']], probe) };
};

it('takes the first Python that is new enough', async () => {
  const { probe, result } = find({ python3: make(10), python: make(13) });
  expect(await result).toEqual(make(10));
  expect(probe).toHaveBeenCalledOnce();
});

it('looks past a missing or old Python', async () => {
  expect(await find({ python: make(12) }).result).toEqual(make(12));
  expect(await find({ python3: make(9), python: make(12) }).result).toEqual(make(12));
});

it('says when there is no Python, or only an old one', async () => {
  await expect(find({}).result).rejects.toMatchObject({
    code: 'PYTHON_MISSING',
    message: 'This app needs Python. Install Python 3.10 or newer, then try again.',
  });
  await expect(find({ python: make(9) }).result).rejects.toMatchObject({
    code: 'PYTHON_TOO_OLD',
    message: 'Python 3.9.1 is too old for this app. Install Python 3.10 or newer, then try again.',
  });
});

it('remembers the Python it found, but looks again after finding none', async () => {
  const search = vi.fn(() => Promise.resolve(make(12)));
  search.mockRejectedValueOnce(new Error('None'));
  const getPython = createPythonFinder(search);
  await expect(getPython()).rejects.toThrow('None');
  await Promise.all([getPython(), getPython()]);
  expect(await getPython()).toEqual(make(12));
  expect(search).toHaveBeenCalledTimes(2);
});

it("finds nothing when a command doesn't exist or isn't Python", async () => {
  expect(await probePython(['offtab-no-such-program'])).toBeUndefined();
  expect(await probePython([process.execPath, '-p', '1'])).toBeUndefined();
});
