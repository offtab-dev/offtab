/** The stable code of a failed IPC call, such as `APP_NEEDS_REVIEW`. */
export const codeOf = (error: unknown): string | undefined =>
  error instanceof Error ? /^([A-Z_]+): /.exec(error.message)?.[1] : undefined;

/** The message to show for a failed IPC call, without the code the preload puts before it. */
export const messageOf = (error: unknown): string => {
  const text = error instanceof Error ? error.message : String(error);
  return text.replace(/^[A-Z_]+: /, '');
};
