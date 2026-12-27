/** Remembers answers, and asks once when several callers want the same one. */
export const createCache = ({ now }) => {
  const entries = new Map();

  /** `maxAge` gives an answer's age limit in milliseconds. It can change, such as at kick-off. */
  return async (key, load, maxAge) => {
    const saved = entries.get(key);
    if (saved?.loading) return saved.loading;
    if (saved && now() - saved.loadedAt < maxAge(saved.value)) return saved.value;

    const loading = load();
    entries.set(key, { loading });
    try {
      const value = await loading;
      entries.set(key, { value, loadedAt: now() });
      return value;
    } catch (error) {
      entries.delete(key);
      throw error;
    }
  };
};
