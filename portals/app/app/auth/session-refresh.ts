// Only the active read may update the view, even if a canceled transport still resolves.
export function createSessionRefresh() {
  let pending: AbortController | undefined;

  return {
    async read<T>(load: (signal: AbortSignal) => Promise<T>, onValue: (value: T) => void, onError: (error: unknown) => void) {
      if (pending) return;
      const attempt = new AbortController();
      pending = attempt;
      try {
        const value = await load(attempt.signal);
        if (!attempt.signal.aborted) onValue(value);
      } catch (error) {
        if (!attempt.signal.aborted) onError(error);
      } finally {
        if (pending === attempt) pending = undefined;
      }
    },
    cancel() {
      pending?.abort();
      pending = undefined;
    },
  };
}
