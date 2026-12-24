/** The message to show for a failed IPC call, without the code the preload puts before it. */
export const messageOf = (error: unknown): string => {
  const text = error instanceof Error ? error.message : String(error);
  return text.replace(/^[A-Z_]+: /, '');
};
