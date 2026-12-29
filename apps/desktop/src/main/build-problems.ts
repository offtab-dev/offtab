import type { Message } from 'esbuild';

const hasMessages = (error: unknown): error is { readonly errors: readonly Message[] } =>
  error instanceof Error && 'errors' in error && Array.isArray(error.errors);

/** Such as `src/ui/index.tsx, line 12: Expected ";" but found "x"`. */
const describe = ({ text, location }: Message): string => {
  if (!location) return text;
  const { file, line } = location;
  return line > 0 ? `${file}, line ${String(line)}: ${text}` : `${file}: ${text}`;
};

/** What went wrong in a build, one line for each problem. */
export const problemsIn = (error: unknown): readonly string[] => {
  if (hasMessages(error)) return error.errors.map(describe);
  return [error instanceof Error ? error.message : String(error)];
};

/** The first problem, and where to find the others. */
export const summariseProblems = (appName: string, problems: readonly string[]): string => {
  const [first = 'Something went wrong.', ...others] = problems;
  const message = `Offtab couldn't build this app. ${first}`;
  if (others.length === 0) return message;
  return `${message} There's more in ~/.offtab/logs/apps/${appName}.log.`;
};
