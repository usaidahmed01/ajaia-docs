/**
 * Saves a document shortly after typing pauses, one request at a time.
 *
 * Status is one of: "saved", "saving", "error", "conflict".
 * After a conflict, saving stops so nobody's work is overwritten.
 */
export function createAutosave({ version, save, onStatus, delay = 800 }) {
  let pending = null; // Reads the newest content; null when all is saved.
  let running = null;
  let conflicted = false;
  let timer;

  async function run() {
    while (pending && !conflicted) {
      const readContent = pending;
      pending = null;
      onStatus("saving");
      try {
        const result = await save(readContent(), version);
        version = result.version;
      } catch (error) {
        pending ??= readContent;
        conflicted = error.status === 409;
        onStatus(conflicted ? "conflict" : "error", error.message);
        return false;
      }
    }
    if (conflicted) return false;
    onStatus("saved");
    return true;
  }

  /** Save now. Resolves to true when nothing is left unsaved. */
  function flush() {
    clearTimeout(timer);
    running ??= run().finally(() => {
      running = null;
    });
    return running;
  }

  return {
    flush,
    changed(readContent) {
      pending = readContent;
      if (conflicted) return;
      onStatus("saving");
      clearTimeout(timer);
      timer = setTimeout(flush, delay);
    },
    hasUnsavedChanges: () => pending !== null || running !== null,
  };
}
